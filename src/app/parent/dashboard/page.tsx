'use client';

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
} from 'lucide-react';

const childSummary = {
  fullName: 'Araav Perera',
  admissionNumber: 'HEI-2026-014',
  className: 'Bright Beginners',
  teacherName: 'Ms. Dilani Fernando',
  attendanceRate: '94%',
  daysPresent: 17,
  totalDays: 18,
  pendingBalance: 'LKR 18,500',
  nextDueDate: '2027-01-05',
  newMaterials: 3,
  upcomingEvents: 2,
};

const recentUpdates = [
  {
    id: 1,
    initials: 'AP',
    title: 'Daily progress updated',
    subtitle: 'Creative Art · Excellent engagement',
    time: 'Today, 10:30 AM',
  },
  {
    id: 2,
    initials: 'BM',
    title: 'New learning material shared',
    subtitle: 'Bright Beginners · Alphabet Workbook PDF',
    time: 'Yesterday',
  },
  {
    id: 3,
    initials: 'FN',
    title: 'Attendance marked present',
    subtitle: 'Checked in at 8:12 AM',
    time: 'Dec 16, 2026',
  },
];

const upcomingEvents = [
  {
    id: 1,
    title: 'Year-End Concert Rehearsal',
    date: 'Dec 21, 2026',
    time: '9:30 AM',
    location: 'Main Activity Hall',
    status: 'Parents notified',
  },
  {
    id: 2,
    title: 'Parent–Teacher Progress Review',
    date: 'Jan 08, 2027',
    time: '1:00 PM',
    location: 'Bright Beginners Room',
    status: 'Scheduled',
  },
];

const weeklyAttendance = [
  { day: 'M', present: true },
  { day: 'T', present: true },
  { day: 'W', present: true },
  { day: 'T', present: true },
  { day: 'F', present: false },
];

export default function ParentDashboardPage() {
  return (
    <div className="space-y-8 font-sans">
      {/* Page Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium tracking-widest text-[#187055] uppercase">
            Parent Overview
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#082F27]">
            Good morning, Parent
          </h1>
          <p className="mt-1 text-[14px] text-[#6B7280]">
            Here is the latest update for {childSummary.fullName} at Handahamy Educational Institute.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/parent/fees"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold transition-colors"
          >
            <span>Pay fees</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Enrolled Child Banner */}
      <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF] flex items-center justify-center text-[#187055] shrink-0">
            <Baby className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-[16px] font-semibold text-[#111827]">
              {childSummary.fullName}
            </h2>
            <p className="text-[14px] text-[#6B7280]">
              {childSummary.className} · Admission #{childSummary.admissionNumber} · {childSummary.teacherName}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1.5 rounded-full bg-[#F5F8F7] text-[#187055] text-[12px] font-medium">
          <CheckCircle2 className="w-4 h-4" />
          Active Enrollment
        </span>
      </div>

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
            {childSummary.attendanceRate}
          </p>
          <p className="mt-1 text-[12px] text-[#6B7280]">
            {childSummary.daysPresent} of {childSummary.totalDays} days this month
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
            {childSummary.pendingBalance}
          </p>
          <p className="mt-1 text-[12px] text-[#6B7280]">
            Due {childSummary.nextDueDate}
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
            {childSummary.newMaterials}
          </p>
          <p className="mt-1 text-[12px] text-[#187055] font-medium">
            New resources available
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
            {childSummary.upcomingEvents}
          </p>
          <p className="mt-1 text-[12px] text-[#6B7280]">
            Scheduled this term
          </p>
        </div>
      </div>

      {/* Middle Row: Weekly Attendance + Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Weekly Attendance Overview */}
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
              4 / 5 days
            </span>
          </div>

          <div className="mt-6 grid grid-cols-5 gap-3">
            {weeklyAttendance.map((item, idx) => (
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
            {upcomingEvents.map((event) => (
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
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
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
            href="/parent/progress"
            className="text-[14px] font-semibold text-[#187055] hover:text-[#145C46]"
          >
            View all
          </Link>
        </div>

        <div className="mt-5 space-y-3">
          {recentUpdates.map((item) => (
            <div
              key={item.id}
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
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}