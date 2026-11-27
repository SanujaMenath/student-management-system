// Validates incoming report filters and checks whether a role may access reports.
import {
  REPORT_TYPES,
  type ReportRequest,
  type ReportType,
  type SnapshotReportType,
} from '../reports';

export type ReportRequestValidationResult =
  | { success: true; data: ReportRequest }
  | { success: false; error: string };

export function isAuthorizedReportRole(role: unknown): role is 'admin' {
  return role === 'admin';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isReportType(value: unknown): value is ReportType {
  return (
    typeof value === 'string' &&
    REPORT_TYPES.some((reportType) => reportType.value === value)
  );
}

function isSnapshotReportType(value: ReportType): value is SnapshotReportType {
  return value === 'enrollment' || value === 'capacity';
}

function isDateOnly(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateReportRequest(
  input: unknown
): ReportRequestValidationResult {
  if (!isRecord(input) || !isReportType(input.reportType) || !isRecord(input.filters)) {
    return { success: false, error: 'Invalid report request.' };
  }

  const { reportType, filters } = input;
  const classId = filters.classId;

  if (
    classId !== undefined &&
    (typeof classId !== 'number' || !Number.isSafeInteger(classId) || classId < 1)
  ) {
    return { success: false, error: 'Class ID must be a positive integer.' };
  }

  const classFilter = classId === undefined ? {} : { classId };

  if (isSnapshotReportType(reportType)) {
    if (filters.fromDate !== undefined || filters.toDate !== undefined) {
      return { success: false, error: 'Snapshot reports do not accept a date range.' };
    }

    return {
      success: true,
      data: { reportType, filters: classFilter },
    };
  }

  if (reportType === 'admission' && classId !== undefined) {
    return {
      success: false,
      error: 'Admission reports do not support class filters.',
    };
  }

  const { fromDate, toDate } = filters;
  if (!isDateOnly(fromDate) || !isDateOnly(toDate)) {
    return {
      success: false,
      error: 'A valid fromDate and toDate in YYYY-MM-DD format are required.',
    };
  }

  if (fromDate > toDate) {
    return { success: false, error: 'fromDate must be on or before toDate.' };
  }

  return {
    success: true,
    data: {
      reportType,
      filters: { ...classFilter, fromDate, toDate },
    },
  };
}
