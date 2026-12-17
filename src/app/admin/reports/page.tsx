'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { getClassOverview } from '@/actions/classes';
import {
  generateReportCsv,
  generateReportPdf,
  getReportData,
  getReportHistory,
  type ReportHistoryEntry,
} from '@/actions/reports';
import {
  REPORT_TYPES,
  type ReportMetric,
  type ReportResponse,
  type ReportType,
} from '@/lib/reports';

const EXPORT_FORMATS = [
  { value: 'pdf', label: 'PDF document' },
  { value: 'csv', label: 'CSV spreadsheet' },
];

const REPORT_HISTORY_PAGE_SIZE = 10;

interface ReportClass {
  id: number;
  name: string;
  capacity: number;
}

const TREND_META: Record<ReportType, { eyebrow: string; title: string }> = {
  enrollment: { eyebrow: 'Current enrollment', title: 'Enrollment by class' },
  admission: { eyebrow: 'Monthly intake', title: 'New admissions trend' },
  fee: { eyebrow: 'Monthly collection', title: 'Fee collection trend' },
  outstanding: { eyebrow: 'Fees to be collected', title: 'Outstanding fees trend' },
  attendance: { eyebrow: 'Monthly average', title: 'Attendance rate trend' },
  capacity: { eyebrow: 'Current enrollment', title: 'Capacity by class' },
};

function todayDate(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

function firstDayOfCurrentMonth(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
}

function usesDateRange(type: ReportType): boolean {
  return type !== 'enrollment' && type !== 'capacity';
}

function supportsClassFilter(type: ReportType): boolean {
  return type !== 'admission';
}

function formatMetric(metric: ReportMetric): string {
  if (metric.format === 'currency') {
    return `LKR ${metric.value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (metric.format === 'percentage') return `${metric.value}%`;
  return metric.value.toLocaleString('en-US');
}

function formatTrendValue(reportType: ReportType, value: number): string {
  if (reportType === 'fee' || reportType === 'outstanding') {
    return `LKR ${value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (reportType === 'attendance') return `${value}%`;
  return value.toLocaleString('en-US');
}

function formatAxisValue(reportType: ReportType, value: number): string {
  const formattedValue = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);

  if (reportType === 'fee' || reportType === 'outstanding') return `LKR ${formattedValue}`;
  if (reportType === 'attendance') return `${formattedValue}%`;
  return formattedValue;
}

function formatPeriod(report: ReportHistoryEntry): string {
  if (!report.from_date || !report.to_date) return 'Current snapshot';
  return `${report.from_date} – ${report.to_date}`;
}

function highlightHistoryMatch(value: string, search: string): ReactNode {
  const searchTerm = search.replace(/[^a-zA-Z0-9 -]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!searchTerm) return value;

  const escapedSearchTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = value.split(new RegExp(`(${escapedSearchTerm})`, 'gi'));
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className="rounded bg-amber-200 px-0.5 text-slate-900">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function Select({
  value,
  onChange,
  options,
  label,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly { value: string; label: string }[];
  label: string;
  id?: string;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full cursor-pointer appearance-none rounded-[12px] border border-[#B8D3C8] bg-white pl-3.5 pr-9 text-[14px] font-semibold text-[#082F27] hover:bg-[#F5F8F7] transition-colors focus:outline-none focus:ring-2 focus:ring-[#187055]/20"
        className="h-11 w-full cursor-pointer appearance-none rounded-[12px] border border-[#B8D3C8] bg-white pl-3.5 pr-9 text-[14px] font-semibold text-[#082F27] hover:bg-[#F5F8F7] transition-colors focus:outline-none focus:ring-2 focus:ring-[#187055]/20"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 8l5 5 5-5" />
      </svg>
    </div>
  );
}

export default function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>('fee');
  const [classValue, setClassValue] = useState('all');
  const [classes, setClasses] = useState<ReportClass[]>([]);
  const [fromDate, setFromDate] = useState(firstDayOfCurrentMonth);
  const [toDate, setToDate] = useState(todayDate);
  const [reportData, setReportData] = useState<ReportResponse | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [classError, setClassError] = useState<string | null>(null);
  const [reportHistory, setReportHistory] = useState<ReportHistoryEntry[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyTotalPages, setHistoryTotalPages] = useState(0);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [exportType, setExportType] = useState<ReportType>('fee');
  const [exportClassValue, setExportClassValue] = useState('all');
  const [exportFormat, setExportFormat] = useState('csv');
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    let active = true;
    getClassOverview()
      .then((rows) => {
        if (active) {
          setClasses(
            rows.map((row) => ({
              id: row.id,
              name: row.name,
              capacity: row.capacity,
            }))
          );
        }
      })
      .catch((error) => {
        console.error('Failed to load report classes:', error);
        if (active) setClassError('Unable to load classes for report filters.');
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setIsLoadingHistory(true);
      getReportHistory({
        page: historyPage,
        pageSize: REPORT_HISTORY_PAGE_SIZE,
        search: historySearch,
      })
        .then((result) => {
          if (!active) return;
          if (result.success) {
            setReportHistory(result.data.items);
            setHistoryTotal(result.data.total);
            setHistoryTotalPages(result.data.totalPages);
            setHistoryError(null);
          } else {
            setReportHistory([]);
            setHistoryTotal(0);
            setHistoryTotalPages(0);
            setHistoryError(result.error.message);
          }
        })
        .catch((error) => {
          console.error('Failed to load report history:', error);
          if (!active) return;
          setReportHistory([]);
          setHistoryTotal(0);
          setHistoryTotalPages(0);
          setHistoryError('Unable to load recent reports.');
        })
        .finally(() => {
          if (active) setIsLoadingHistory(false);
        });
    }, historySearch ? 300 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [historyPage, historySearch]);

  const usesMonthlyData = usesDateRange(reportType);
  const reportSupportsClass = supportsClassFilter(reportType);
  const trend = reportData?.trend ?? [];
  const peakValue = Math.max(...trend.map((point) => point.value), 0);
  const rawAxisStep = peakValue / 4;
  const axisMagnitude = rawAxisStep > 0 ? 10 ** Math.floor(Math.log10(rawAxisStep)) : 1;
  const normalizedAxisStep = rawAxisStep / axisMagnitude;
  const niceAxisStep =
    peakValue === 0
      ? 1
      : ([1, 2, 2.5, 5, 10].find((step) => normalizedAxisStep <= step) ?? 10) *
        axisMagnitude;
  const axisMax =
    peakValue === 0 ? 1 : Math.ceil(peakValue / niceAxisStep) * niceAxisStep;
  const axisTicks = Array.from(
    { length: Math.round(axisMax / niceAxisStep) + 1 },
    (_, index) => index * niceAxisStep
  );
  const meta = TREND_META[reportType];
  const exportUsesDateRange = usesDateRange(exportType);
  const exportUsesClass = supportsClassFilter(exportType);

  const buildFilters = (type: ReportType, selectedClass: string) => {
    const classFilter =
      supportsClassFilter(type) && selectedClass !== 'all'
        ? { classId: Number(selectedClass) }
        : {};
    return usesDateRange(type)
      ? { ...classFilter, fromDate, toDate }
      : classFilter;
  };

  const refreshHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const result = await getReportHistory({
        page: historyPage,
        pageSize: REPORT_HISTORY_PAGE_SIZE,
        search: historySearch,
      });
      if (result.success) {
        setReportHistory(result.data.items);
        setHistoryTotal(result.data.total);
        setHistoryTotalPages(result.data.totalPages);
        setHistoryError(null);
      } else {
        setReportHistory([]);
        setHistoryTotal(0);
        setHistoryTotalPages(0);
        setHistoryError(result.error.message);
      }
    } catch (error) {
      console.error('Failed to refresh report history:', error);
      setReportHistory([]);
      setHistoryTotal(0);
      setHistoryTotalPages(0);
      setHistoryError('Unable to load recent reports.');
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleRunReport = async () => {
    setIsLoadingReport(true);
    setReportError(null);
    try {
      const result = await getReportData({
        reportType,
        filters: buildFilters(reportType, classValue),
      });
      if (result.success) {
        setReportData(result.data);
      } else {
        setReportData(null);
        setReportError(result.error.message);
      }
    } catch (error) {
      console.error('Failed to load report data:', error);
      setReportData(null);
      setReportError('Unable to generate this report. Please try again.');
    } finally {
      setIsLoadingReport(false);
    }
  };

  const handleExportSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setExportError(null);

    const filters = buildFilters(exportType, exportClassValue);

    setIsExporting(true);
    try {
      if (exportFormat === 'pdf') {
        const result = await generateReportPdf({ reportType: exportType, filters });
        if (!result.success) {
          setExportError(result.error.message);
          return;
        }

        const binary = atob(result.contentBase64);
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index += 1) {
          bytes[index] = binary.charCodeAt(index);
        }

        const blob = new Blob([bytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = result.filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setIsExportDialogOpen(false);
        void refreshHistory();
        return;
      }

      const result = await generateReportCsv({ reportType: exportType, filters });
      if (!result.success) {
        setExportError(result.error.message);
        return;
      }

      const blob = new Blob([result.content], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setIsExportDialogOpen(false);
      void refreshHistory();
    } catch (error) {
      console.error('Failed to generate report CSV:', error);
      setExportError('Unable to generate the report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10 font-sans text-[#374151]">
    <div className="space-y-6 pb-10 font-sans text-[#374151]">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Reports</h1>
        <p className="mt-0.5 text-xs text-slate-500">
          View fee, admission, enrollment and capacity reports. Attendance reports are unavailable until attendance tracking is added.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.03)] sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="report-type" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Report type
            </label>
            <Select
              id="report-type"
              label="Report type"
              value={reportType}
              onChange={(v) => {
                setReportType(v as ReportType);
                setReportData(null);
                setReportError(null);
              }}
              options={REPORT_TYPES}
            />
          </div>
          {usesMonthlyData && (
            <>
              <div>
                <label htmlFor="report-from" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  From
                </label>
                <input
                  id="report-from"
                  type="date"
                  max={toDate || todayDate()}
                  value={fromDate}
                  onChange={(event) => {
                    setFromDate(event.target.value);
                    setReportData(null);
                    setReportError(null);
                  }}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0C4A35]/20"
                />
              </div>
              <div>
                <label htmlFor="report-to" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  To
                </label>
                <input
                  id="report-to"
                  type="date"
                  min={fromDate || undefined}
                  max={todayDate()}
                  value={toDate}
                  onChange={(event) => {
                    setToDate(event.target.value);
                    setReportData(null);
                    setReportError(null);
                  }}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0C4A35]/20"
                />
              </div>
            </>
          )}
          {reportSupportsClass && (
            <div>
              <label htmlFor="report-class" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Class
              </label>
              <Select
                id="report-class"
                label="Class"
                value={classValue}
                onChange={(value) => {
                  setClassValue(value);
                  setReportData(null);
                  setReportError(null);
                }}
                options={[
                  { value: 'all', label: 'All classes' },
                  ...classes.map((c) => ({ value: String(c.id), label: c.name })),
                ]}
              />
            </div>
          )}
        </div>
        {classError && (
          <p role="alert" className="mt-3 text-xs text-red-700">{classError}</p>
        )}
        {usesMonthlyData && fromDate && toDate && fromDate > toDate && (
          <p role="alert" className="mt-3 text-xs text-red-700">
            The start date must be on or before the end date.
          </p>
        )}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setExportType(reportType);
              setExportClassValue(classValue);
              setExportError(null);
              setIsExportDialogOpen(true);
            }}
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Export report
          </button>
          <button
            type="button"
            onClick={handleRunReport}
            disabled={isLoadingReport || (usesMonthlyData && (!fromDate || !toDate || fromDate > toDate))}
            className="h-11 rounded-xl bg-[#0C4A35] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#072B20] focus:outline-none focus:ring-2 focus:ring-[#0C4A35]/20 disabled:cursor-wait disabled:opacity-60"
          >
            {isLoadingReport ? 'Loading report…' : 'Generate report'}
          </button>
        </div>
      </div>

      {/* Chart + summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-[16px] border border-[#D8E4DF] bg-white p-5">
          <p className="text-[12px] font-medium uppercase tracking-wider text-[#6B7280]">{meta.eyebrow}</p>
          <h2 className="mt-0.5 text-[16px] font-semibold text-[#111827]">{meta.title}</h2>

          {reportError && (
            <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {reportError}
            </p>
          )}

          {isLoadingReport ? (
            <div className="mt-6 flex h-[250px] items-center justify-center text-sm text-slate-400">
              Loading report data…
            </div>
          ) : !reportData ? (
            <div className="mt-6 flex h-[250px] items-center justify-center text-center text-sm text-slate-400">
              Choose report filters and generate a report to see results.
            </div>
          ) : trend.length === 0 ? (
            <div className="mt-6 flex h-[250px] items-center justify-center text-center text-sm text-slate-400">
              No trend data found for these filters.
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-[72px_minmax(0,1fr)] gap-x-2">
                <div className="relative h-[250px]" aria-hidden="true">
                  {axisTicks.map((tick) => (
                    <span
                      key={tick}
                      className="absolute right-0 -translate-y-1/2 whitespace-nowrap text-right text-[10px] leading-none text-slate-400"
                      style={{ bottom: `${(tick / axisMax) * 100}%` }}
                    >
                      {formatAxisValue(reportType, tick)}
                    </span>
                  ))}
                </div>
                <div
                  aria-label={`${meta.title}. Vertical scale from ${formatAxisValue(
                    reportType,
                    0
                  )} to ${formatAxisValue(reportType, axisMax)}.`}
                  className="relative h-[250px]"
                  role="img"
                >
                  {axisTicks.map((tick) => (
                    <div
                      key={tick}
                      className="absolute inset-x-0 border-t border-dashed border-slate-200"
                      style={{ top: `${100 - (tick / axisMax) * 100}%` }}
                    />
                  ))}
                  <div className="absolute inset-0 z-10 flex items-end">
                    {trend.map((point, index) => (
                      <div
                        key={`${point.label}-${index}`}
                        className="flex h-full flex-1 items-end justify-center"
                        title={`${point.label}: ${formatTrendValue(reportType, point.value)}`}
                      >
                        <div
                          className="w-11 rounded-t-md bg-[#0C4A35] transition-[height] duration-500"
                          style={{ height: `${(point.value / axisMax) * 100}%` }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div aria-hidden="true" />
                <div className="mt-3 flex">
                  {trend.map((point, index) => (
                    <span
                      key={`${point.label}-${index}`}
                      title={point.label}
                      className="min-w-0 flex-1 truncate px-1 text-center text-xs font-medium text-slate-400"
                    >
                      {point.label}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>

        <aside className="rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.03)] sm:p-6">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Report summary</p>
          <h2 className="mt-0.5 text-base font-bold text-slate-900">
            {reportData &&
            reportData.reportType !== 'enrollment' &&
            reportData.reportType !== 'capacity'
              ? `${reportData.filters.fromDate} – ${reportData.filters.toDate}`
              : 'Current snapshot'}
          </h2>

          {reportData ? (
            <dl className="mt-4 border-t border-slate-100">
              {reportData.summary.map((metric, index) => (
                <div
                  key={metric.key}
                  className={`flex min-h-[59px] items-center justify-between gap-3 ${
                    index < reportData.summary.length - 1 ? 'border-b border-slate-100' : ''
                  }`}
                >
                  <dt className="text-xs text-slate-500">{metric.label}</dt>
                  <dd className="text-right text-xs font-bold text-slate-900">{formatMetric(metric)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-400">
              Summary metrics will appear here.
            </p>
          )}
        </aside>
      </div>

      {/* Saved report history */}
      <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent reports</h2>
            <p className="mt-0.5 text-xs text-slate-500">Latest saved report exports</p>
          </div>
          <button
            type="button"
            onClick={() => void refreshHistory()}
            disabled={isLoadingHistory}
            className="w-fit rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
          >
            {isLoadingHistory ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        <div className="border-b border-slate-100 p-4 sm:px-6">
          <label htmlFor="report-history-search" className="sr-only">
            Search report history
          </label>
          <input
            id="report-history-search"
            type="search"
            value={historySearch}
            onChange={(event) => {
              setHistorySearch(event.target.value);
              setHistoryPage(1);
            }}
            placeholder="Search reports by name, file, or format..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0C4A35]/20 sm:max-w-sm"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="bg-slate-50/40 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-5 py-3 sm:px-6">Report</th>
                <th className="px-5 py-3">Format</th>
                <th className="px-5 py-3">Period</th>
                <th className="px-5 py-3">Class</th>
                <th className="px-5 py-3">Generated</th>
                <th className="px-5 py-3">Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoadingHistory ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                    Loading recent reports…
                  </td>
                </tr>
              ) : historyError ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-red-600">
                    {historyError}
                  </td>
                </tr>
              ) : reportHistory.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                    {historySearch
                      ? 'No reports match your search.'
                      : 'No reports have been exported yet.'}
                  </td>
                </tr>
              ) : (
                reportHistory.map((report) => {
                  const reportLabel =
                    REPORT_TYPES.find((option) => option.value === report.report_type)?.label ??
                    report.report_type;
                  const classLabel =
                    report.class_id === null
                      ? 'All classes'
                      : classes.find((classroom) => classroom.id === report.class_id)?.name ??
                        'Class no longer available';

                  return (
                    <tr key={report.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-semibold text-slate-800 sm:px-6">
                        <div>{highlightHistoryMatch(reportLabel, historySearch)}</div>
                        <div className="mt-1 break-all text-[10px] font-normal text-slate-400">
                          {highlightHistoryMatch(report.file_name, historySearch)}
                        </div>
                      </td>
                      <td className="px-5 py-4 uppercase text-slate-600">
                        {highlightHistoryMatch(report.export_format, historySearch)}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {highlightHistoryMatch(formatPeriod(report), historySearch)}
                      </td>
                      <td className="px-5 py-4 text-slate-600">{classLabel}</td>
                      <td className="px-5 py-4 text-slate-500 sm:px-6">
                        {new Date(report.generated_at).toLocaleString('en-GB')}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-slate-500">
            Showing {historyTotal === 0 ? 0 : (historyPage - 1) * REPORT_HISTORY_PAGE_SIZE + 1}
            {'–'}
            {Math.min(historyPage * REPORT_HISTORY_PAGE_SIZE, historyTotal)} of {historyTotal} reports
          </p>
          <div className="flex items-center gap-2">
            <span className="mr-2 text-xs text-slate-500">
              Page {historyTotalPages === 0 ? 0 : historyPage} of {historyTotalPages}
            </span>
            <button
              type="button"
              onClick={() => setHistoryPage((page) => Math.max(page - 1, 1))}
              disabled={isLoadingHistory || historyPage <= 1}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setHistoryPage((page) => Math.min(page + 1, historyTotalPages))}
              disabled={isLoadingHistory || historyPage >= historyTotalPages}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {isExportDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F27]/60 backdrop-blur-sm p-4 print:hidden"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F27]/60 backdrop-blur-sm p-4 print:hidden"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !isExporting) setIsExportDialogOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-dialog-title"
            className="w-full max-w-xl rounded-[16px] border border-[#D8E4DF] bg-white p-5 shadow-xl sm:p-7"
            className="w-full max-w-xl rounded-[16px] border border-[#D8E4DF] bg-white p-5 shadow-xl sm:p-7"
          >
            <h2 id="export-dialog-title" className="text-xl font-bold text-slate-900">
              Export report
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose the report filters and download format.
            </p>

            <form className="mt-6 space-y-4" onSubmit={handleExportSubmit}>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#374151]" htmlFor="export-type">
                <label className="mb-1.5 block text-[12px] font-medium text-[#374151]" htmlFor="export-type">
                  Report type
                </label>
                <Select
                  label="Report type"
                  id="export-type"
                  value={exportType}
                  onChange={(value) => {
                    setExportType(value as ReportType);
                    setExportError(null);
                  }}
                  options={REPORT_TYPES}
                />
              </div>

              {exportUsesDateRange && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor="export-from">
                      From
                    </label>
                    <input
                      id="export-from"
                      type="date"
                      required
                      max={toDate || undefined}
                      value={fromDate}
                      onChange={(event) => {
                        setFromDate(event.target.value);
                        setReportData(null);
                      }}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0C4A35]/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor="export-to">
                      To
                    </label>
                    <input
                      id="export-to"
                      type="date"
                      required
                      min={fromDate || undefined}
                      value={toDate}
                      onChange={(event) => {
                        setToDate(event.target.value);
                        setReportData(null);
                      }}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0C4A35]/20"
                    />
                  </div>
                </div>
              )}

              {exportUsesClass && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor="export-class">
                    Class
                  </label>
                  <Select
                    label="Class"
                    id="export-class"
                    value={exportClassValue}
                    onChange={setExportClassValue}
                    options={[
                      { value: 'all', label: 'All classes' },
                      ...classes.map((c) => ({ value: String(c.id), label: c.name })),
                    ]}
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#374151]" htmlFor="export-format">
                <label className="mb-1.5 block text-[12px] font-medium text-[#374151]" htmlFor="export-format">
                  Format
                </label>
                <Select
                  label="Format"
                  id="export-format"
                  value={exportFormat}
                  onChange={(value) => {
                    setExportFormat(value);
                    setExportError(null);
                  }}
                  options={EXPORT_FORMATS}
                />
              </div>

              {exportError && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {exportError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isExporting) setIsExportDialogOpen(false);
                  }}
                  disabled={isExporting}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isExporting}
                  className="rounded-xl bg-[#0C4A35] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#072B20] disabled:cursor-wait disabled:opacity-60"
                >
                  {isExporting ? 'Generating…' : 'Generate'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
