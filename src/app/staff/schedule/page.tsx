'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Clock,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';
import { getStaffSchedule, type StaffEventItem } from '@/actions/schedule';
import {
  buildWeeklyTimetable,
  formatEventDate,
  type AssignedClassSchedule,
} from '@/lib/schedule';

function getEventStatusStyle(status: StaffEventItem['status']) {
  switch (status) {
    case 'Parents notified':
      return 'bg-emerald-50 text-[#187055] border border-emerald-200/70';
    case 'Scheduled':
      return 'bg-sky-50 text-sky-800 border border-sky-200/70';
    case 'Planning':
      return 'bg-amber-50 text-amber-800 border border-amber-200/80';
    default:
      return 'bg-slate-100 text-slate-600 border border-slate-200';
  }
}

export default function StaffSchedulePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [classes, setClasses] = useState<AssignedClassSchedule[]>([]);
  const [events, setEvents] = useState<StaffEventItem[]>([]);
  const [eventSearch, setEventSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<StaffEventItem | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const result = await getStaffSchedule();
      if (!active) return;

      if (!result.success) {
        setError(result.error ?? 'Failed to load your schedule.');
      } else {
        setError(null);
      }

      setClasses(result.classes);
      setEvents(result.upcomingEvents);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const weeklyTimetable = useMemo(() => buildWeeklyTimetable(classes), [classes]);

  const filteredEvents = useMemo(() => {
    const q = eventSearch.toLowerCase().trim();
    if (!q) return events;
    return events.filter(
      (evt) =>
        evt.title.toLowerCase().includes(q) ||
        evt.location.toLowerCase().includes(q) ||
        (evt.description ?? '').toLowerCase().includes(q)
    );
  }, [events, eventSearch]);

  return (
    <div className="min-h-screen bg-[#F5F8F7] px-6 py-10 lg:px-10 font-sans text-[#374151]">
      <div className="max-w-[1280px] mx-auto w-full space-y-6">
        {/* Header */}
        <div>
          <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
            STAFF PORTAL
          </p>
          <h1 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
            Teaching Schedule &amp; Events
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-1">
            Review your weekly class timetable and upcoming nursery events.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-[16px] border border-red-200 bg-red-50 px-5 py-4 text-[14px] text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
            <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
              <span>Assigned Classes</span>
              <div className="w-9 h-9 rounded-[12px] bg-[#F5F8F7] text-[#187055] flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
            </div>
            <p className="text-2xl font-semibold text-[#111827] mt-2">
              {loading ? '—' : classes.length}
            </p>
            <p className="text-[12px] font-medium text-[#187055] mt-1">
              Monday to Friday sessions
            </p>
          </div>

          <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
            <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
              <span>Upcoming Events</span>
              <div className="w-9 h-9 rounded-[12px] bg-[#F5F8F7] text-[#082F27] flex items-center justify-center">
                <CalendarDays className="w-5 h-5" />
              </div>
            </div>
            <p className="text-2xl font-semibold text-[#111827] mt-2">
              {loading ? '—' : events.length}
            </p>
            <p className="text-[12px] font-medium text-[#6B7280] mt-1">
              Scheduled institute activities
            </p>
          </div>

          <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
            <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
              <span>Next Event</span>
              <div className="w-9 h-9 rounded-[12px] bg-amber-50 text-amber-700 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
            </div>
            <p className="text-[16px] font-semibold text-[#111827] mt-2 truncate">
              {loading
                ? '—'
                : events[0]
                ? events[0].title
                : 'No upcoming events'}
            </p>
            <p className="text-[12px] font-medium text-[#6B7280] mt-1">
              {events[0]
                ? `${formatEventDate(events[0].event_date)} · ${events[0].event_time}`
                : 'Check back for new dates'}
            </p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Weekly Teaching Timetable */}
          <section className="lg:col-span-2 bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
            <div className="px-6 py-5 border-b border-[#D8E4DF]">
              <h2 className="text-[18px] font-semibold text-[#082F27]">
                Weekly Teaching Timetable
              </h2>
              <p className="text-[13px] text-[#6B7280] mt-0.5">
                Standard weekday teaching hours based on your assigned classroom(s).
              </p>
            </div>

            {loading ? (
              <div className="p-10 text-center text-[14px] text-[#6B7280]">
                Loading timetable...
              </div>
            ) : classes.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-[15px] font-semibold text-[#111827]">
                  No classes assigned yet
                </p>
                <p className="text-[13px] text-[#6B7280]">
                  Once an administrator assigns you to a classroom, your weekday timetable will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#D8E4DF]">
                {weeklyTimetable.map((slot) => (
                  <div
                    key={slot.day}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-[#F5F8F7]/60 transition-colors"
                  >
                    <div className="w-32 shrink-0">
                      <span className="inline-block px-3 py-1 rounded-[10px] bg-[#F5F8F7] border border-[#D8E4DF] text-[13px] font-semibold text-[#082F27]">
                        {slot.day}
                      </span>
                    </div>

                    <div className="flex-1 space-y-2">
                      {slot.entries.map((entry) => (
                        <div
                          key={`${slot.day}-${entry.classId}`}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7]/60 px-4 py-3"
                        >
                          <div>
                            <p className="text-[14px] font-semibold text-[#111827]">
                              {entry.className}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 mt-1 text-[12px] text-[#6B7280]">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#187055]" />
                                {entry.room}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Users className="w-3.5 h-3.5 text-[#187055]" />
                                {entry.ageGroup}
                              </span>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#187055] whitespace-nowrap">
                            <Clock className="w-4 h-4" />
                            {entry.timeRange}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Upcoming Events Sidebar */}
          <section className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden flex flex-col">
            <div className="px-6 py-5 border-b border-[#D8E4DF] space-y-3">
              <div>
                <h2 className="text-[18px] font-semibold text-[#082F27]">
                  Upcoming Events
                </h2>
                <p className="text-[13px] text-[#6B7280] mt-0.5">
                  Nursery-wide dates and parent events.
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={eventSearch}
                  onChange={(e) => setEventSearch(e.target.value)}
                  placeholder="Search events..."
                  className="w-full pl-10 pr-3.5 py-2 text-[13px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
                />
              </div>
            </div>

            <div className="p-4 space-y-3 flex-1">
              {loading ? (
                <p className="py-8 text-center text-[13px] text-[#6B7280]">
                  Loading events...
                </p>
              ) : filteredEvents.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-[#6B7280]">
                  No upcoming events found.
                </p>
              ) : (
                filteredEvents.map((evt) => (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => setSelectedEvent(evt)}
                    className="w-full text-left rounded-[14px] border border-[#D8E4DF] p-4 hover:border-[#187055]/50 hover:bg-[#F5F8F7]/60 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#187055]">
                        {formatEventDate(evt.event_date)}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${getEventStatusStyle(
                          evt.status
                        )}`}
                      >
                        {evt.status}
                      </span>
                    </div>

                    <h3 className="text-[14px] font-semibold text-[#111827]">
                      {evt.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#6B7280]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {evt.event_time}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {evt.location}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-event-detail-title"
        >
          <div
            className="absolute inset-0 bg-[#082F27]/50 backdrop-blur-xs"
            onClick={() => setSelectedEvent(null)}
          />
          <div className="relative w-full max-w-lg rounded-[20px] bg-white border border-[#D8E4DF] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium ${getEventStatusStyle(
                    selectedEvent.status
                  )}`}
                >
                  {selectedEvent.status}
                </span>
                <h2
                  id="staff-event-detail-title"
                  className="text-xl font-semibold text-[#082F27]"
                >
                  {selectedEvent.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
                className="p-2 rounded-[10px] bg-[#F5F8F7] hover:bg-[#E8F0EC] text-[#374151]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF] p-4 text-[13px]">
              <div className="flex items-center gap-2 text-[#374151]">
                <CalendarDays className="w-4 h-4 text-[#187055]" />
                <span>{formatEventDate(selectedEvent.event_date)}</span>
              </div>
              <div className="flex items-center gap-2 text-[#374151]">
                <Clock className="w-4 h-4 text-[#187055]" />
                <span>{selectedEvent.event_time}</span>
              </div>
              <div className="flex items-center gap-2 text-[#374151] sm:col-span-2">
                <MapPin className="w-4 h-4 text-[#187055]" />
                <span>{selectedEvent.location}</span>
              </div>
            </div>

            <p className="text-[14px] text-[#374151] leading-relaxed">
              {selectedEvent.description?.trim() ||
                'No additional event description has been posted by administration.'}
            </p>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="px-5 py-2.5 rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
