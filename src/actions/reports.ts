'use server';

import { createClient } from '@/lib/supabase/server';
import type { ReportResponse } from '@/lib/reports';
import {
  createAdmissionReport,
  createFeeReport,
  createReportPdf,
  createReportCsv,
  createSnapshotReport,
  getReportCsvFilename,
  getReportPdfFilename,
  type ActiveStudentClassRow,
  type AdmissionReportRequest,
  type AdmissionReportRow,
  type ClassReportRow,
  type FeeReportRequest,
  type InvoiceReportRow,
  type SnapshotReportRequest,
} from '@/lib/report-calculations';
import { isAuthorizedReportRole, validateReportRequest } from '@/lib/validations/reports';

export type ReportActionErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'AUTHENTICATION_FAILED'
  | 'ACCESS_CHECK_FAILED'
  | 'FORBIDDEN'
  | 'DATABASE_QUERY_FAILED'
  | 'REPORT_HISTORY_READ_FAILED'
  | 'REPORT_HISTORY_WRITE_FAILED'
  | 'REPORTS_NOT_READY';

export interface ReportActionError {
  code: ReportActionErrorCode;
  message: string;
}

export type ReportActionResult =
  | { success: true; data: ReportResponse }
  | { success: false; error: ReportActionError };

export type ReportCsvActionResult =
  | { success: true; filename: string; content: string }
  | { success: false; error: ReportActionError };

export type ReportPdfActionResult =
  | { success: true; filename: string; contentBase64: string }
  | { success: false; error: ReportActionError };

export interface ReportHistoryEntry {
  id: string;
  report_type: string;
  export_format: 'csv' | 'pdf';
  file_name: string;
  from_date: string | null;
  to_date: string | null;
  class_id: number | null;
  generated_at: string;
}

export type ReportHistoryActionResult =
  | { success: true; data: ReportHistoryEntry[] }
  | { success: false; error: ReportActionError };

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

type ReportActionFailure = { success: false; error: ReportActionError };

type LoadedReportResult =
  | { success: true; data: ReportResponse; supabase: SupabaseServerClient; generatedBy: string }
  | ReportActionFailure;

function failure(code: ReportActionErrorCode, message: string): ReportActionFailure {
  return { success: false, error: { code, message } };
}

function csvFailure(
  code: ReportActionErrorCode,
  message: string
): ReportCsvActionResult {
  return { success: false, error: { code, message } };
}

function pdfFailure(
  code: ReportActionErrorCode,
  message: string
): ReportPdfActionResult {
  return { success: false, error: { code, message } };
}

function historyFailure(
  code: ReportActionErrorCode,
  message: string
): ReportHistoryActionResult {
  return { success: false, error: { code, message } };
}

function nextDate(date: string): string {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString();
}

async function getInvoiceRows(
  supabase: SupabaseServerClient,
  dateField: 'created_at' | 'paid_at',
  fromDate: string,
  toDate: string,
  studentIds?: string[]
) {
  let query = supabase
    .from('fee_invoices')
    .select('amount, amount_paid, due_date, paid_at')
    .in('status', ['pending', 'paid'])
    .gte(dateField, `${fromDate}T00:00:00.000Z`)
    .lt(dateField, nextDate(toDate));

  if (studentIds) {
    query = query.in('student_id', studentIds);
  }

  return query;
}

async function loadFeeReport(
  supabase: SupabaseServerClient,
  request: FeeReportRequest
): Promise<ReportActionResult> {
  let studentIds: string[] | undefined;
  if (request.filters.classId !== undefined) {
    const { data: students, error } = await supabase
      .from('students')
      .select('id')
      .eq('class_id', request.filters.classId);

    if (error) {
      console.error('Failed to fetch report class students:', error.message);
      return failure('DATABASE_QUERY_FAILED', 'Unable to load report data.');
    }

    studentIds = (students ?? []).map((student) => student.id);
    if (studentIds.length === 0) {
      return { success: true, data: createFeeReport(request, [], []) };
    }
  }

  const [invoiceResult, paymentResult] = await Promise.all([
    getInvoiceRows(
      supabase,
      'created_at',
      request.filters.fromDate,
      request.filters.toDate,
      studentIds
    ),
    getInvoiceRows(
      supabase,
      'paid_at',
      request.filters.fromDate,
      request.filters.toDate,
      studentIds
    ),
  ]);
  const queryError = invoiceResult.error ?? paymentResult.error;

  if (queryError) {
    console.error('Failed to fetch fee report invoices:', queryError.message);
    return failure('DATABASE_QUERY_FAILED', 'Unable to load report data.');
  }

  return {
    success: true,
    data: createFeeReport(
      request,
      (invoiceResult.data ?? []) as InvoiceReportRow[],
      (paymentResult.data ?? []) as InvoiceReportRow[]
    ),
  };
}

async function loadAdmissionReport(
  supabase: SupabaseServerClient,
  request: AdmissionReportRequest
): Promise<ReportActionResult> {
  const { data, error } = await supabase
    .from('admissions')
    .select('status, created_at')
    .gte('created_at', `${request.filters.fromDate}T00:00:00.000Z`)
    .lt('created_at', nextDate(request.filters.toDate));

  if (error) {
    console.error('Failed to fetch admissions report:', error.message);
    return failure('DATABASE_QUERY_FAILED', 'Unable to load report data.');
  }

  return {
    success: true,
    data: createAdmissionReport(request, (data ?? []) as AdmissionReportRow[]),
  };
}

async function loadSnapshotReport(
  supabase: SupabaseServerClient,
  request: SnapshotReportRequest
): Promise<ReportActionResult> {
  let classQuery = supabase
    .from('classes')
    .select('id, name, capacity')
    .order('name', { ascending: true });

  if (request.filters.classId !== undefined) {
    classQuery = classQuery.eq('id', request.filters.classId);
  }

  const [classResult, studentResult] = await Promise.all([
    classQuery,
    supabase
      .from('students')
      .select('class_id')
      .eq('status', 'Active')
      .not('class_id', 'is', null),
  ]);
  const queryError = classResult.error ?? studentResult.error;

  if (queryError) {
    console.error('Failed to fetch enrollment report:', queryError.message);
    return failure('DATABASE_QUERY_FAILED', 'Unable to load report data.');
  }

  const classes = (classResult.data ?? []) as ClassReportRow[];
  const classIds = new Set(classes.map((classroom) => classroom.id));
  const activeStudents = ((studentResult.data ?? []) as ActiveStudentClassRow[]).filter(
    (student) => student.class_id !== null && classIds.has(student.class_id)
  );

  return {
    success: true,
    data: createSnapshotReport(request, classes, activeStudents),
  };
}

async function loadReportData(input: unknown): Promise<LoadedReportResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authenticationError,
  } = await supabase.auth.getUser();

  if (authenticationError) {
    console.error('Failed to authenticate report request:', authenticationError.message);
    return failure(
      'AUTHENTICATION_FAILED',
      'Unable to verify your sign-in. Please try again.'
    );
  }

  if (!user) {
    return failure('UNAUTHENTICATED', 'Authentication is required to access reports.');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('Failed to verify report access:', profileError.message);
    return failure('ACCESS_CHECK_FAILED', 'Unable to verify report access.');
  }

  if (!isAuthorizedReportRole(profile?.role)) {
    return failure('FORBIDDEN', 'Administrator access is required to view reports.');
  }

  const validation = validateReportRequest(input);
  if (!validation.success) {
    return failure('INVALID_REQUEST', validation.error);
  }

  const request = validation.data;
  if (request.reportType === 'fee' || request.reportType === 'outstanding') {
    const report = await loadFeeReport(supabase, request);
    return report.success
      ? { ...report, supabase, generatedBy: user.id }
      : report;
  }
  if (request.reportType === 'admission') {
    const report = await loadAdmissionReport(supabase, request);
    return report.success
      ? { ...report, supabase, generatedBy: user.id }
      : report;
  }
  if (request.reportType === 'enrollment' || request.reportType === 'capacity') {
    const report = await loadSnapshotReport(supabase, request);
    return report.success
      ? { ...report, supabase, generatedBy: user.id }
      : report;
  }

  return failure('REPORTS_NOT_READY', 'This report type is not available yet.');
}

export async function getReportData(input: unknown): Promise<ReportActionResult> {
  const result = await loadReportData(input);
  return result.success
    ? { success: true, data: result.data }
    : result;
}

async function saveReportHistory(
  supabase: SupabaseServerClient,
  generatedBy: string,
  report: ReportResponse,
  exportFormat: 'csv' | 'pdf',
  filename: string
): Promise<ReportActionFailure | null> {
  const hasDateRange =
    report.reportType !== 'enrollment' && report.reportType !== 'capacity';
  const { error } = await supabase.from('report_history').insert({
    report_type: report.reportType,
    export_format: exportFormat,
    file_name: filename,
    from_date: hasDateRange ? report.filters.fromDate : null,
    to_date: hasDateRange ? report.filters.toDate : null,
    class_id: report.filters.classId ?? null,
    generated_by: generatedBy,
  });

  if (error) {
    console.error('Failed to save report history:', error.message);
    return failure(
      'REPORT_HISTORY_WRITE_FAILED',
      'The report was generated, but its history could not be saved.'
    );
  }

  return null;
}

export async function getReportHistory(): Promise<ReportHistoryActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authenticationError,
  } = await supabase.auth.getUser();

  if (authenticationError) {
    console.error('Failed to authenticate report history request:', authenticationError.message);
    return historyFailure(
      'AUTHENTICATION_FAILED',
      'Unable to verify your sign-in. Please try again.'
    );
  }

  if (!user) {
    return historyFailure('UNAUTHENTICATED', 'Authentication is required to view report history.');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('Failed to verify report history access:', profileError.message);
    return historyFailure('ACCESS_CHECK_FAILED', 'Unable to verify report access.');
  }

  if (!isAuthorizedReportRole(profile?.role)) {
    return historyFailure('FORBIDDEN', 'Administrator access is required to view report history.');
  }

  const { data, error } = await supabase
    .from('report_history')
    .select('id, report_type, export_format, file_name, from_date, to_date, class_id, generated_at')
    .order('generated_at', { ascending: false })
    .limit(50);

  if (error) {
    console.error('Failed to fetch report history:', error.message);
    return historyFailure('REPORT_HISTORY_READ_FAILED', 'Unable to load report history.');
  }

  return { success: true, data: (data ?? []) as ReportHistoryEntry[] };
}

export async function generateReportCsv(input: unknown): Promise<ReportCsvActionResult> {
  const result = await loadReportData(input);
  if (!result.success) {
    return csvFailure(result.error.code, result.error.message);
  }

  const filename = getReportCsvFilename(result.data);
  const historyError = await saveReportHistory(
    result.supabase,
    result.generatedBy,
    result.data,
    'csv',
    filename
  );
  if (historyError) return csvFailure(historyError.error.code, historyError.error.message);

  return {
    success: true,
    filename,
    content: createReportCsv(result.data),
  };
}

export async function generateReportPdf(input: unknown): Promise<ReportPdfActionResult> {
  const result = await loadReportData(input);
  if (!result.success) {
    return pdfFailure(result.error.code, result.error.message);
  }

  try {
    const pdf = await createReportPdf(result.data);
    const filename = getReportPdfFilename(result.data);
    const historyError = await saveReportHistory(
      result.supabase,
      result.generatedBy,
      result.data,
      'pdf',
      filename
    );
    if (historyError) return pdfFailure(historyError.error.code, historyError.error.message);

    return {
      success: true,
      filename,
      contentBase64: pdf.toString('base64'),
    };
  } catch (error) {
    console.error('Failed to generate report PDF:', error);
    return pdfFailure('DATABASE_QUERY_FAILED', 'Unable to generate the PDF report.');
  }
}
