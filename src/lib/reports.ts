// Shared report options and request/response types for the UI and server actions.
export const REPORT_TYPES = [
  { value: 'enrollment', label: 'Enrollment reports' },
  { value: 'admission', label: 'Admission reports' },
  { value: 'fee', label: 'Fee collection reports' },
  { value: 'outstanding', label: 'Outstanding reports' },
  { value: 'attendance', label: 'Attendance reports' },
  { value: 'capacity', label: 'Class capacity reports' },
] as const;

export type ReportType = (typeof REPORT_TYPES)[number]['value'];

export type DateRangeReportType = Exclude<ReportType, 'enrollment' | 'capacity'>;
export type SnapshotReportType = Extract<ReportType, 'enrollment' | 'capacity'>;

export interface ReportFilters {
  classId?: number;
  fromDate?: string;
  toDate?: string;
}

type DateRangeFilters = Required<Pick<ReportFilters, 'fromDate' | 'toDate'>> &
  Pick<ReportFilters, 'classId'>;
type SnapshotFilters = Pick<ReportFilters, 'classId'>;

type DateRangeReportRequest = {
  [Type in DateRangeReportType]: { reportType: Type; filters: DateRangeFilters };
}[DateRangeReportType];

type SnapshotReportRequest = {
  [Type in SnapshotReportType]: { reportType: Type; filters: SnapshotFilters };
}[SnapshotReportType];

export type ReportRequest = DateRangeReportRequest | SnapshotReportRequest;

export type ReportValueFormat = 'count' | 'currency' | 'percentage';

export interface ReportMetric {
  key: string;
  label: string;
  value: number;
  format: ReportValueFormat;
}

export interface ReportTrendPoint {
  label: string;
  value: number;
}

export type ReportResponse = ReportRequest & {
  summary: ReportMetric[];
  trend: ReportTrendPoint[];
};
