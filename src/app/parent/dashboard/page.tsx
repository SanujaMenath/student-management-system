'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Baby,
  CalendarCheck,
  Receipt,
  BookOpen,
  Calendar,
  ArrowRight,
  ChevronRight,
  Bell,
  CheckCircle2,
  Clock,
  Loader2,
} from 'lucide-react';
import { getPortalUserSummary } from '@/actions/auth';
import {
  getMyChildren,
  getParentInvoices,
  getParentAnnouncements,
} from '@/actions/children';
import { getParentLearningMaterials } from '@/actions/learning-materials';
import { getParentEvents } from '@/actions/parent-events';

interface ChildSummary {
  id: string;
  fullName: string;
  admissionNumber: string;
  className: string;
  teacherName: string;
}

interface UpdateRow {
  id: string;
  initials: string;
  title: string;
  subtitle: string;
  time: string;
}

interface EventRow {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
}


const mockAttendance = {
  rate: '94%',
  daysPresent: 17,
  totalDays: 18,
  weekly: [
    { day: 'M', present: true },
    { day: 'T', present: true },
    { day: 'W', present: true },
    { day: 'T', present: true },
    { day: 'F', present: false },
  ],
};

function formatDate(raw?: string | null): string {
  if (!raw) return 'TBD';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getInitials(text: string): string {
  const parts = text.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return text.slice(0, 2).toUpperCase() || 'AN';
}

export default function ParentDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [parentName, setParentName] = useState('Parent');
  const [child, setChild] = useState<ChildSummary | null>(null);
  const [pendingBalance, setPendingBalance] = useState(0);
  const [nextDueDate, setNextDueDate] = useState<string | null>(null);
  const [materialsCount, setMaterialsCount] = useState(0);
  const [upcomingEvents, setUpcomingEvents] = useState<EventRow[]>([]);
  const [recentUpdates, setRecentUpdates] = useState<UpdateRow[]>([]);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [summaryRes, childrenRes, invoicesRes, eventsRes, announcementsRes] =
          await Promise.allSettled([
            getPortalUserSummary(),
            getMyChildren(),
            getParentInvoices(),
            getParentEvents(),
            getParentAnnouncements(),
          ]);

        if (!active) return;

        // 1. Parent name
        if (summaryRes.status === 'fulfilled' && summaryRes.value) {
          const val = summaryRes.value as {
            fullName?: string;
            full_name?: string;
            name?: string;
          };
          const resolvedName = val.fullName ?? val.full_name ?? val.name;
          if (resolvedName) setParentName(resolvedName);
        }

        // 2. Active child
        let activeChildId = '';
        if (childrenRes.status === 'fulfilled' && Array.isArray(childrenRes.value)) {
          const first = childrenRes.value[0] as
            | {
                id?: string;
                first_name?: string;
                last_name?: string;
                full_name?: string;
                admission_number?: string;
                class_name?: string;
                classes?: {
                  name?: string;
                  teacher?: { full_name?: string } | null;
                  staff?: { full_name?: string } | null;
                } | null;
                teacher_name?: string;
              }
            | undefined;

          if (first?.id) {
            activeChildId = first.id;
            setChild({
              id: first.id,
              fullName:
                first.full_name?.trim() ||
                `${first.first_name ?? ''} ${first.last_name ?? ''}`.trim() ||
                'Student',
              admissionNumber: first.admission_number ?? 'N/A',
              className: first.classes?.name ?? first.class_name ?? 'Unassigned',
              teacherName:
                first.classes?.teacher?.full_name ??
                first.classes?.staff?.full_name ??
                first.teacher_name ??
                'Class Teacher',
            });
          }
        }

        // 3. Invoices / pending balance
        if (invoicesRes.status === 'fulfilled' && Array.isArray(invoicesRes.value)) {
          let totalPending = 0;
          let earliestDue: string | null = null;

          for (const inv of invoicesRes.value as Array<{
            amount?: number | string;
            amount_paid?: number | string;
            status?: string;
            due_date?: string | null;
          }>) {
            const status = (inv.status ?? '').toLowerCase();
            if (status === 'paid' || status === 'cancelled') continue;
            const remaining = Math.max(
              0,
              Number(inv.amount ?? 0) - Number(inv.amount_paid ?? 0)
            );
            totalPending += remaining;
            if (inv.due_date && (!earliestDue || inv.due_date < earliestDue)) {
              earliestDue = inv.due_date;
            }
          }

          setPendingBalance(totalPending);
          setNextDueDate(earliestDue);
        }

        // 4. Upcoming events
        if (eventsRes.status === 'fulfilled' && Array.isArray(eventsRes.value)) {
          const rows = eventsRes.value as Array<{
            id?: string | number;
            title?: string;
            event_date?: string | null;
            date?: string | null;
            start_time?: string | null;
            time?: string | null;
            location?: string | null;
          }>;
          setUpcomingEvents(
            rows.slice(0, 3).map((ev, i) => ({
              id: String(ev.id ?? `ev-${i}`),
              title: ev.title ?? 'School Event',
              date: formatDate(ev.event_date ?? ev.date),
              time: ev.start_time ?? ev.time ?? 'TBD',
              location: ev.location ?? 'Institute Campus',
            }))
          );
        }

        // 5. Recent updates
        if (
          announcementsRes.status === 'fulfilled' &&
          Array.isArray(announcementsRes.value)
        ) {
          const rows = announcementsRes.value as Array<{
            id?: string | number;
            title?: string;
            category?: string | null;
            published_at?: string | null;
            created_at?: string | null;
          }>;
          setRecentUpdates(
            rows.slice(0, 3).map((ann, i) => {
              const title = ann.title ?? 'Announcement';
              return {
                id: String(ann.id ?? `ann-${i}`),
                initials: getInitials(title),
                title,
                subtitle: ann.category ?? 'General Notice',
                time: formatDate(ann.published_at ?? ann.created_at),
              };
            })
          );
        }

        // 6. Learning materials count for the active child
        if (activeChildId) {
          const matRes = await getParentLearningMaterials(activeChildId);
          if (active && matRes?.success && Array.isArray(matRes.materials)) {
            setMaterialsCount(matRes.materials.length);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-[#6B7280]">
        <Loader2 className="w-5 h-5 animate-spin text-[#187055]" />
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-8 font-sans">
      {/* Page Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium tracking-widest text-[#187055] uppercase">
            Parent Overview
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#082F27]">
            Good morning, {parentName}
          </h1>
          <p className="mt-1 text-[14px] text-[#6B7280]">
            {child
              ? `Here is the latest update for ${child.fullName} at Handahamy Educational Institute.`
              : 'Welcome to the Handahamy Educational Institute parent portal.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/payments"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold transition-colors"
          >
            <span>Pay fees</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Enrolled Child Banner */}
      {child ? (
        <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF] flex items-center justify-center text-[#187055] shrink-0">
              <Baby className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-[#111827]">
                {child.fullName}
              </h2>
              <p className="text-[14px] text-[#6B7280]">
                {child.className} · Admission #{child.admissionNumber} ·{' '}
                {child.teacherName}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1.5 rounded-full bg-[#F5F8F7] text-[#187055] text-[12px] font-medium">
            <CheckCircle2 className="w-4 h-4" />
            Active Enrollment
          </span>
        </div>
      ) : (
        <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5 text-[14px] text-[#6B7280]">
          No enrolled child is currently linked to your account. Please contact
          the institute office if you believe this is an error.
        </div>
      )}

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5">
          <div className="w-10 h-10 rounded-[12px] bg-[#F5F8F7] text-[#187055] flex items-center justify-center">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <p className="mt-4 text-[12px] font-medium text-[#6B7280]">
            Attendance Rate
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#111827]">
            {mockAttendance.rate}
          </p>
          <p className="mt-1 text-[12px] text-[#6B7280]">
            {mockAttendance.daysPresent} of {mockAttendance.totalDays} days this month
          </p>
        </div>

        <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5">
          <div className="w-10 h-10 rounded-[12px] bg-[#F5F8F7] text-[#187055] flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
          <p className="mt-4 text-[12px] font-medium text-[#6B7280]">
            Pending Balance
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#111827]">
            LKR {pendingBalance.toLocaleString()}
          </p>
          <p className="mt-1 text-[12px] text-[#6B7280]">
            {nextDueDate ? `Due ${formatDate(nextDueDate)}` : 'No pending dues'}
          </p>
        </div>

        <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5">
          <div className="w-10 h-10 rounded-[12px] bg-[#F5F8F7] text-[#187055] flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <p className="mt-4 text-[12px] font-medium text-[#6B7280]">
            Learning Materials
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#111827]">
            {materialsCount}
          </p>
          <p className="mt-1 text-[12px] text-[#187055] font-medium">
            {materialsCount === 1 ? 'Resource available' : 'Resources available'}
          </p>
        </div>

        <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5">
          <div className="w-10 h-10 rounded-[12px] bg-[#F5F8F7] text-[#187055] flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
          <p className="mt-4 text-[12px] font-medium text-[#6B7280]">
            Upcoming Events
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#111827]">
            {upcomingEvents.length}
          </p>
          <p className="mt-1 text-[12px] text-[#6B7280]">
            Scheduled this term
          </p>
        </div>
      </div>

      {/* Middle Row: Weekly Attendance + Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Weekly Attendance Overview (Mock) */}
        <div className="lg:col-span-2 bg-white border border-[#D8E4DF] rounded-[16px] p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[12px] font-medium tracking-widest text-[#6B7280] uppercase">
                Attendance Overview
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-[#111827]">
                This week
              </h2>
            </div>
            <span className="px-3 py-1.5 rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] text-[12px] font-semibold">
              {mockAttendance.weekly.filter((d) => d.present).length} /{' '}
              {mockAttendance.weekly.length} days
            </span>
          </div>

          <div className="mt-6 grid grid-cols-5 gap-3">
            {mockAttendance.weekly.map((item, idx) => (
              <div
                key={`${item.day}-${idx}`}
                className="flex flex-col items-center gap-2 p-4 rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF]"
              >
                <span className="text-[12px] font-medium text-[#6B7280]">
                  {item.day}
                </span>
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    item.present
                      ? 'bg-[#187055] text-white'
                      : 'bg-white border border-[#D8E4DF] text-[#9CA3AF]'
                  }`}
                >
                  {item.present ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Clock className="w-5 h-5" />
                  )}
                </div>
                <span className="text-[12px] font-medium text-[#374151]">
                  {item.present ? 'Present' : 'Upcoming'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[12px] font-medium tracking-widest text-[#6B7280] uppercase">
                Up Next
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-[#111827]">
                Events
              </h2>
            </div>
            <Link
              href="/parent/events"
              className="text-[14px] font-semibold text-[#187055] hover:text-[#145C46]"
            >
              View all
            </Link>
          </div>

          <div className="mt-5 space-y-3 flex-1">
            {upcomingEvents.length === 0 ? (
              <p className="text-[14px] text-[#6B7280]">
                No upcoming events scheduled.
              </p>
            ) : (
              upcomingEvents.map((event) => (
                <div
                  key={event.id}
                  className="p-4 rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[14px] font-semibold text-[#111827]">
                      {event.title}
                    </p>
                    <Bell className="w-4 h-4 text-[#187055] shrink-0 mt-0.5" />
                  </div>
                  <p className="mt-1 text-[12px] text-[#6B7280]">
                    {event.date} at {event.time}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#6B7280]">
                    {event.location}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Announcements */}
      <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[12px] font-medium tracking-widest text-[#6B7280] uppercase">
              Recent
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-[#111827]">
              Recent updates
            </h2>
          </div>
          <Link
            href="/parent/announcements"
            className="text-[14px] font-semibold text-[#187055] hover:text-[#145C46]"
          >
            View all
          </Link>
        </div>

        <div className="mt-5 space-y-3">
          {recentUpdates.length === 0 ? (
            <p className="text-[14px] text-[#6B7280]">
              No recent announcements yet.
            </p>
          ) : (
            recentUpdates.map((item) => (
              <Link
                key={item.id}
                href="/parent/announcements"
                className="flex items-center justify-between gap-4 p-4 rounded-[12px] border border-[#D8E4DF] hover:bg-[#F5F8F7] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#F5F8F7] text-[#187055] font-semibold text-[12px] flex items-center justify-center shrink-0">
                    {item.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#111827] truncate">
                      {item.title}
                    </p>
                    <p className="text-[12px] text-[#6B7280] truncate">
                      {item.subtitle} · {item.time}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}