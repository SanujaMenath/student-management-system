'use server';

import { createClient } from '@/lib/supabase/server';
import type { ReportMetric, ReportResponse, ReportRequest } from '@/lib/reports';
import { isAuthorizedReportRole, validateReportRequest } from '@/lib/validations/reports';

export type ReportActionErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'AUTHENTICATION_FAILED'
  | 'ACCESS_CHECK_FAILED'
  | 'FORBIDDEN'
  | 'DATABASE_QUERY_FAILED'
  | 'REPORTS_NOT_READY';

export interface ReportActionError {
  code: ReportActionErrorCode;
  message: string;
}

export type ReportActionResult =
  | { success: true; data: ReportResponse }
  | { success: false; error: ReportActionError };

function failure(code: ReportActionErrorCode, message: string): ReportActionResult {
  return { success: false, error: { code, message } };
}

interface InvoiceReportRow {
  amount: number;
  amount_paid: number;
  due_date: string;
  paid_at: string | null;
}

type InvoiceDateField = 'created_at' | 'paid_at';
type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

function nextDate(date: string): string {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString();
}

async function getInvoiceRows(
  supabase: SupabaseServerClient,
  dateField: InvoiceDateField,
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

function toCents(amount: number): number {
  return Math.round(Number(amount) * 100);
}

function fromCents(amount: number): number {
  return amount / 100;
}

function createFeeReport(
  request: ReportRequest,
  asOfDate: string,
  invoiceRows: InvoiceReportRow[],
  paymentRows: InvoiceReportRow[]
): ReportResponse {
  const invoiceTotals = invoiceRows.reduce(
    (totals, invoice) => {
      const amount = toCents(invoice.amount);
      const paid = toCents(invoice.amount_paid);
      const outstanding = Math.max(amount - paid, 0);

      totals.billed += amount;
      totals.outstanding += outstanding;
      if (invoice.due_date <= asOfDate) {
        totals.overdue += outstanding;
        if (outstanding > 0) totals.overdueInvoices += 1;
      }

      return totals;
    },
    { billed: 0, outstanding: 0, overdue: 0, overdueInvoices: 0 }
  );

  const monthlyCollections = new Map<string, number>();
  let collected = 0;
  for (const payment of paymentRows) {
    const paid = toCents(payment.amount_paid);
    collected += paid;

    if (payment.paid_at) {
      const month = new Date(payment.paid_at).toISOString().slice(0, 7);
      monthlyCollections.set(month, (monthlyCollections.get(month) ?? 0) + paid);
    }
  }

  const summary: ReportMetric[] =
    request.reportType === 'outstanding'
      ? [
          {
            key: 'outstanding',
            label: 'Outstanding balance',
            value: fromCents(invoiceTotals.outstanding),
            format: 'currency',
          },
          {
            key: 'overdue',
            label: 'Overdue balance',
            value: fromCents(invoiceTotals.overdue),
            format: 'currency',
          },
          {
            key: 'overdueInvoices',
            label: 'Overdue invoices',
            value: invoiceTotals.overdueInvoices,
            format: 'count',
          },
        ]
      : [
          {
            key: 'billed',
            label: 'Total billed',
            value: fromCents(invoiceTotals.billed),
            format: 'currency',
          },
          {
            key: 'collected',
            label: 'Collected during period',
            value: fromCents(collected),
            format: 'currency',
          },
          {
            key: 'outstanding',
            label: 'Outstanding balance',
            value: fromCents(invoiceTotals.outstanding),
            format: 'currency',
          },
        ];

  return {
    ...request,
    summary,
    trend: [...monthlyCollections.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([label, amount]) => ({ label, value: fromCents(amount) })),
  };
}

export async function getReportData(input: unknown): Promise<ReportActionResult> {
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
  if (request.reportType !== 'fee' && request.reportType !== 'outstanding') {
    return failure('REPORTS_NOT_READY', 'This report type is not available yet.');
  }

  let studentIds: string[] | undefined;
  if (request.filters.classId !== undefined) {
    const { data: students, error: studentsError } = await supabase
      .from('students')
      .select('id')
      .eq('class_id', request.filters.classId);

    if (studentsError) {
      console.error('Failed to fetch report class students:', studentsError.message);
      return failure('DATABASE_QUERY_FAILED', 'Unable to load report data.');
    }

    studentIds = (students ?? []).map((student) => student.id);
    if (studentIds.length === 0) {
      return {
        success: true,
        data: createFeeReport(request, request.filters.toDate, [], []),
      };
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
      request.filters.toDate,
      (invoiceResult.data ?? []) as InvoiceReportRow[],
      (paymentResult.data ?? []) as InvoiceReportRow[]
    ),
  };
}
