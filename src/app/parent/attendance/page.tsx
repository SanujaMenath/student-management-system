'use client';

import { useMemo, useState } from 'react';
import {
  CalendarX2,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileText,
} from 'lucide-react';

type AttendanceStatus = 'Present' | 'Late' | 'Absent' | 'Excused';

interface ChildSummary {
  id: string;
  full_name: string;
  class_name: string;
}

interface AttendanceItem {
  id: string;
  student_id: string;
  date: string;
  status: AttendanceStatus;
  check_in_time: string | null;
  notes: string | null;
}

const SAMPLE_CHILDREN: ChildSummary[] = [
  { id: 'STU-001', full_name: 'Aarav Perera', class_name: 'Bright Beginners' },
];

const SAMPLE_RECORDS: AttendanceItem[] = [
  {
    id: 'ATT-017',
    student_id: 'STU-001',
    date: '2027-01-01',
    status: 'Present',
    check_in_time: '08:15 AM',
    notes: null,
  },
  {
    id: 'ATT-016',
    student_id: 'STU-001',
    date: '2026-12-31',
    status: 'Present',
    check_in_time: '08:10 AM',
    notes: null,
  },
  {
    id: 'ATT-015',
    student_id: 'STU-001',
    date: '2026-12-30',
    status: 'Late',
    check_in_time: '08:45 AM',
    notes: 'Arrived during morning circle time.',
  },
  {
    id: 'ATT-014',
    student_id: 'STU-001',
    date: '2026-12-29',
    status: 'Present',
    check_in_time: '08:12 AM',
    notes: null,
  },
  {
    id: 'ATT-013',
    student_id: 'STU-001',
    date: '2026-12-28',
    status: 'Present',
    check_in_time: '08:08 AM',
    notes: null,
  },
  {
    id: 'ATT-012',
    student_id: 'STU-001',
    date: '2026-12-25',
    status: 'Present',
    check_in_time: '08:14 AM',
    notes: null,
  },
  {
    id: 'ATT-011',
    student_id: 'STU-001',
    date: '2026-12-24',
    status: 'Absent',
    check_in_time: null,
    notes: 'Parent informed office of fever.',
  },
];

const PAGE_SIZE = 10;

function formatAttendanceDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const parsed = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(parsed.getTime())) return monthKey;
  return parsed.toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
}

export default function ParentAttendancePage() {
  const [selectedChildId, setSelectedChildId] = useState(SAMPLE_CHILDREN[0].id);
  const [selectedMonth, setSelectedMonth] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<'All' | AttendanceStatus>('All');
  const [page, setPage] = useState(1);

  const activeChild =
    SAMPLE_CHILDREN.find((c) => c.id === selectedChildId) ?? SAMPLE_CHILDREN[0];

  const childRecords = useMemo(
    () => SAMPLE_RECORDS.filter((r) => r.student_id === activeChild.id),
    [activeChild.id]
  );

  const availableMonths = useMemo(() => {
    const keys = Array.from(new Set(childRecords.map((r) => getMonthKey(r.date))));
    return keys.sort((a, b) => b.localeCompare(a));
  }, [childRecords]);

  const monthScopedRecords = useMemo(() => {
    if (selectedMonth === 'All') return childRecords;
    return childRecords.filter((r) => getMonthKey(r.date) === selectedMonth);
  }, [childRecords, selectedMonth]);

  const stats = useMemo(() => {
    const total = monthScopedRecords.length;
    const present = monthScopedRecords.filter((r) => r.status === 'Present').length;
    const late = monthScopedRecords.filter((r) => r.status === 'Late').length;
    const absent = monthScopedRecords.filter((r) => r.status === 'Absent').length;
    const excused = monthScopedRecords.filter((r) => r.status === 'Excused').length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : null;

    return { total, present, late, absent, excused, rate };
  }, [monthScopedRecords]);

  const filteredRecords = useMemo(() => {
    if (selectedStatus === 'All') return monthScopedRecords;
    return monthScopedRecords.filter((r) => r.status === selectedStatus);
  }, [monthScopedRecords, selectedStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRecords = filteredRecords.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="space-y-6 text-slate-900 pb-10 font-sans">
      {/* Header & Child Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
            PARENT PORTAL
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            Attendance
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            <span className="font-semibold text-slate-700">{activeChild.full_name}</span>
            {` · ${activeChild.class_name} · Attendance summary`}
          </p>
        </div>

        {SAMPLE_CHILDREN.length > 1 && (
          <div className="relative w-full sm:w-auto">
            <select
              aria-label="Select child"
              value={activeChild.id}
              onChange={(e) => {
                setSelectedChildId(e.target.value);
                setSelectedMonth('All');
                setSelectedStatus('All');
                setPage(1);
              }}
              className="appearance-none w-full sm:w-auto pl-3.5 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#072B20] shadow-xs hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#072B20]/15"
            >
              {SAMPLE_CHILDREN.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.full_name} ({child.class_name})
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          </div>
        )}
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#187055] flex items-center justify-center">
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Attendance rate</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {stats.rate !== null ? `${stats.rate}%` : '—'}
            </p>
            <p className="text-[11px] text-[#187055] font-medium mt-1">
              Includes late arrivals
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#187055] flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Present</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.present}</p>
            <p className="text-[11px] text-[#187055] font-medium mt-1">
              On-time arrivals
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Late</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.late}</p>
            <p className="text-[11px] text-amber-700 font-medium mt-1">
              Late arrivals
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
            <CalendarX2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Absent</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.absent}</p>
            <p className="text-[11px] text-rose-700 font-medium mt-1">
              {stats.excused > 0
                ? `Days missed (${stats.excused} excused)`
                : 'Days missed'}
            </p>
          </div>
        </div>
      </div>

      {/* Daily Attendance List Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Daily attendance</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredRecords.length} of {monthScopedRecords.length} recorded school days
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <select
                aria-label="Filter by month"
                value={selectedMonth}
                onChange={(e) => {
                  setSelectedMonth(e.target.value);
                  setPage(1);
                }}
                className="appearance-none pl-3.5 pr-8 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#072B20]/15"
              >
                <option value="All">All months</option>
                {availableMonths.map((monthKey) => (
                  <option key={monthKey} value={monthKey}>
                    {formatMonthLabel(monthKey)}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                aria-label="Filter by status"
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value as 'All' | AttendanceStatus);
                  setPage(1);
                }}
                className="appearance-none pl-3.5 pr-8 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#072B20]/15"
              >
                <option value="All">All statuses</option>
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Absent">Absent</option>
                <option value="Excused">Excused</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            </div>
          </div>
        </div>

        {paginatedRecords.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <p className="text-sm font-semibold text-slate-800">
              No attendance records match your filter
            </p>
            <p className="text-xs text-slate-500">
              Try selecting a different month or status filter above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {paginatedRecords.map((row) => (
              <div
                key={row.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70 transition"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-semibold text-slate-900">
                      {formatAttendanceDate(row.date)}
                    </span>
                    {row.check_in_time && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        <Clock className="w-3 h-3 text-slate-400" />
                        Arrived {row.check_in_time}
                      </span>
                    )}
                  </div>
                  {row.notes && (
                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{row.notes}</span>
                    </p>
                  )}
                </div>

                <span
                  className={`self-start sm:self-center inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                    row.status === 'Present'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                      : row.status === 'Late'
                      ? 'bg-amber-50 text-amber-800 border-amber-200/80'
                      : row.status === 'Excused'
                      ? 'bg-sky-50 text-sky-800 border-sky-200/80'
                      : 'bg-rose-50 text-rose-700 border-rose-200/80'
                  }`}
                >
                  {row.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {filteredRecords.length > PAGE_SIZE && (
          <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}