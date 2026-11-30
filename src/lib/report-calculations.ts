// Converts queried database rows into report summaries, trends, CSV, and PDF content.
import PDFDocument from 'pdfkit';
import type { ReportMetric, ReportResponse, ReportTrendPoint } from './reports';

export interface InvoiceReportRow {
  amount: number;
  amount_paid: number;
  due_date: string;
  paid_at: string | null;
}

export interface AdmissionReportRow {
  status: string;
  created_at: string;
}

export interface ClassReportRow {
  id: number;
  name: string;
  capacity: number;
}

export interface ActiveStudentClassRow {
  class_id: number | null;
}

interface DateRangeFilter {
  fromDate: string;
  toDate: string;
  classId?: number;
}

interface SnapshotFilter {
  classId?: number;
}

export type FeeReportRequest = {
  reportType: 'fee' | 'outstanding';
  filters: DateRangeFilter;
};

export type AdmissionReportRequest = {
  reportType: 'admission';
  filters: DateRangeFilter;
};

export type SnapshotReportRequest = {
  reportType: 'enrollment' | 'capacity';
  filters: SnapshotFilter;
};

export function getReportDateBounds(fromDate: string, toDate: string) {
  const endExclusive = new Date(`${toDate}T00:00:00.000Z`);
  endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
  return {
    fromInclusive: `${fromDate}T00:00:00.000Z`,
    toExclusive: endExclusive.toISOString(),
  };
}

function toCents(amount: number): number {
  return Math.round(Number(amount) * 100);
}

function fromCents(amount: number): number {
  return amount / 100;
}

function metric(
  key: string,
  label: string,
  value: number,
  format: ReportMetric['format']
): ReportMetric {
  return { key, label, value, format };
}

export function createFeeReport(
  request: FeeReportRequest,
  invoiceRows: InvoiceReportRow[],
  paymentRows: InvoiceReportRow[]
): ReportResponse {
  const invoiceTotals = invoiceRows.reduce(
    (totals, invoice) => {
      const amount = toCents(invoice.amount);
      const outstanding = Math.max(amount - toCents(invoice.amount_paid), 0);

      totals.billed += amount;
      totals.outstanding += outstanding;
      if (invoice.due_date <= request.filters.toDate) {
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
          metric('outstanding', 'Outstanding balance', fromCents(invoiceTotals.outstanding), 'currency'),
          metric('overdue', 'Overdue balance', fromCents(invoiceTotals.overdue), 'currency'),
          metric('overdueInvoices', 'Overdue invoices', invoiceTotals.overdueInvoices, 'count'),
        ]
      : [
          metric('billed', 'Total billed', fromCents(invoiceTotals.billed), 'currency'),
          metric('collected', 'Collected during period', fromCents(collected), 'currency'),
          metric('outstanding', 'Outstanding balance', fromCents(invoiceTotals.outstanding), 'currency'),
        ];

  return {
    ...request,
    summary,
    trend: [...monthlyCollections.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([label, amount]) => ({ label, value: fromCents(amount) })),
  };
}

export function createAdmissionReport(
  request: AdmissionReportRequest,
  admissions: AdmissionReportRow[]
): ReportResponse {
  const statusCounts = new Map<string, number>([
    ['Pending Review', 0],
    ['Interview Scheduled', 0],
    ['Approved', 0],
    ['Rejected', 0],
  ]);
  const monthlyCounts = new Map<string, number>();

  for (const admission of admissions) {
    statusCounts.set(admission.status, (statusCounts.get(admission.status) ?? 0) + 1);
    const month = new Date(admission.created_at).toISOString().slice(0, 7);
    monthlyCounts.set(month, (monthlyCounts.get(month) ?? 0) + 1);
  }

  const summary = [
    metric('applications', 'Applications', admissions.length, 'count'),
    metric('approved', 'Approved', statusCounts.get('Approved') ?? 0, 'count'),
    metric('pendingReview', 'Pending review', statusCounts.get('Pending Review') ?? 0, 'count'),
    metric(
      'interviewScheduled',
      'Interview scheduled',
      statusCounts.get('Interview Scheduled') ?? 0,
      'count'
    ),
    metric('rejected', 'Rejected', statusCounts.get('Rejected') ?? 0, 'count'),
  ];

  return {
    ...request,
    summary,
    trend: [...monthlyCounts.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([label, value]) => ({ label, value })),
  };
}

export function createSnapshotReport(
  request: SnapshotReportRequest,
  classes: ClassReportRow[],
  activeStudents: ActiveStudentClassRow[]
): ReportResponse {
  const enrollmentByClass = new Map<number, number>();
  for (const student of activeStudents) {
    if (student.class_id !== null) {
      enrollmentByClass.set(
        student.class_id,
        (enrollmentByClass.get(student.class_id) ?? 0) + 1
      );
    }
  }

  const enrolled = classes.reduce(
    (total, classroom) => total + (enrollmentByClass.get(classroom.id) ?? 0),
    0
  );
  const capacity = classes.reduce((total, classroom) => total + Number(classroom.capacity), 0);
  const availableSeats = Math.max(capacity - enrolled, 0);
  const utilization = capacity > 0 ? Math.round((enrolled / capacity) * 100) : 0;
  const summary = [
    metric('classes', 'Classes', classes.length, 'count'),
    metric('capacity', 'Total capacity', capacity, 'count'),
    metric('enrolled', 'Active students enrolled', enrolled, 'count'),
    metric('availableSeats', 'Seats available', availableSeats, 'count'),
    metric('utilization', 'Capacity utilization', utilization, 'percentage'),
  ];
  const trend: ReportTrendPoint[] = classes.map((classroom) => ({
    label: classroom.name,
    value:
      request.reportType === 'capacity'
        ? Number(classroom.capacity)
        : enrollmentByClass.get(classroom.id) ?? 0,
  }));

  return { ...request, summary, trend };
}

function csvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === 'string' && /^\s*[=+\-@]/.test(value)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export function createReportCsv(report: ReportResponse): string {
  const rows: (string | number)[][] = [
    ['Section', 'Label', 'Value', 'Format'],
    ...report.summary.map((item) => ['Summary', item.label, item.value, item.format]),
    ...report.trend.map((point) => ['Trend', point.label, point.value, '']),
  ];

  return `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
}

export function getReportCsvFilename(report: ReportResponse): string {
  const suffix =
    'fromDate' in report.filters
      ? `${report.filters.fromDate}_to_${report.filters.toDate}`
      : 'current';
  return `${report.reportType}-report-${suffix}.csv`;
}

export function getReportPdfFilename(report: ReportResponse): string {
  const suffix =
    'fromDate' in report.filters
      ? `${report.filters.fromDate}_to_${report.filters.toDate}`
      : 'current';
  return `${report.reportType}-report-${suffix}.pdf`;
}

function formatPdfValue(item: ReportMetric): string {
  if (item.format === 'currency') {
    return `LKR ${item.value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (item.format === 'percentage') return `${item.value}%`;
  return String(item.value);
}

export async function createReportPdf(report: ReportResponse): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const document = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];

    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);

    document
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor('#0F172A')
      .text('HANDAHAMY');

    document
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#64748B')
      .text('EDUCATIONAL INSTITUTE');

    document.moveDown(0.75);

    document
      .font('Helvetica-Bold')
      .fontSize(20)
      .fillColor('#0C4A35')
      .text(`${report.reportType.charAt(0).toUpperCase()}${report.reportType.slice(1)} Report`, {
        continued: false,
      });

    document
      .moveDown(0.25)
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#64748B')
      .text(`Generated on: ${new Date().toISOString().slice(0, 10)} (UTC)`);

    document.moveDown();
    document.fontSize(11).fillColor('#334155').text('Report summary');
    document.moveDown(0.5);

    for (const item of report.summary) {
      document
        .fontSize(10)
        .fillColor('#475569')
        .text(`${item.label}:`, { continued: true })
        .fillColor('#0F172A')
        .text(` ${formatPdfValue(item)}`);
    }

    document.moveDown();
    document.fontSize(11).fillColor('#334155').text('Trend');
    document.moveDown(0.5);

    for (const point of report.trend) {
      document
        .fontSize(10)
        .fillColor('#475569')
        .text(`${point.label}: ${point.value.toLocaleString('en-US')}`);
    }

    document.end();
  });
}
