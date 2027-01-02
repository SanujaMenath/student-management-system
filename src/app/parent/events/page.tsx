'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  Clock,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  getParentEventNotifications,
  getParentEvents,
  markAllParentEventNotificationsRead,
  markParentEventNotificationRead,
  type ParentEventItem,
  type ParentEventNotification,
} from '@/actions/parent-events';
import { formatEventDate } from '@/lib/schedule';

type EventTimeFilter = 'Upcoming' | 'Past' | 'All';

export default function ParentEventsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [upcomingEvents, setUpcomingEvents] = useState<ParentEventItem[]>([]);
  const [pastEvents, setPastEvents] = useState<ParentEventItem[]>([]);
  const [notifications, setNotifications] = useState<ParentEventNotification[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState<EventTimeFilter>('Upcoming');
  const [selectedEvent, setSelectedEvent] = useState<ParentEventItem | null>(null);
  const [busyNotifId, setBusyNotifId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [eventsRes, notifRes] = await Promise.all([
        getParentEvents(),
        getParentEventNotifications(),
      ]);
      if (!active) return;

      setUpcomingEvents(eventsRes.upcoming);
      setPastEvents(eventsRes.past);
      setNotifications(notifRes.notifications);
      setError(eventsRes.error ?? notifRes.error ?? null);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.is_read),
    [notifications]
  );

  const displayedEvents = useMemo(() => {
    const base =
      timeFilter === 'Upcoming'
        ? upcomingEvents
        : timeFilter === 'Past'
        ? pastEvents
        : [...upcomingEvents, ...pastEvents];

    const q = searchQuery.toLowerCase().trim();
    if (!q) return base;

    return base.filter(
      (evt) =>
        evt.title.toLowerCase().includes(q) ||
        evt.location.toLowerCase().includes(q) ||
        (evt.description ?? '').toLowerCase().includes(q)
    );
  }, [upcomingEvents, pastEvents, timeFilter, searchQuery]);

  const handleMarkRead = async (id: string) => {
    setBusyNotifId(id);
    const res = await markParentEventNotificationRead(id);
    setBusyNotifId(null);

    if (res.success) {
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, is_read: true } : item))
      );
    }
  };

  const handleMarkAllRead = async () => {
    const unreadIds = unreadNotifications.map((n) => n.id);
    if (unreadIds.length === 0) return;

    setMarkingAll(true);
    const res = await markAllParentEventNotificationsRead(unreadIds);
    setMarkingAll(false);

    if (res.success) {
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
    }
  };

  return (
    <div className="space-y-6 text-slate-900 pb-10 font-sans">
      {/* Header */}
      <div>
        <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
          PARENT PORTAL
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
          Events &amp; Notifications
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          View upcoming nursery events and stay updated with event notifications from Handahamy.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Event Notifications Panel */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#072B20] flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Event Notifications
                {unreadNotifications.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#B91C1C] text-white">
                    {unreadNotifications.length} new
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-500">
                Alerts published when administration schedules or updates an event.
              </p>
            </div>
          </div>

          {unreadNotifications.length > 0 && (
            <button
              type="button"
              disabled={markingAll}
              onClick={() => void handleMarkAllRead()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#072B20] transition disabled:opacity-50"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {markingAll ? 'Updating...' : 'Mark all read'}
            </button>
          )}
        </div>

        {loading ? (
          <p className="text-xs text-slate-400 py-2">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">
            No event notifications yet. You will be alerted here when new events are announced.
          </p>
        ) : (
          <div className="space-y-2">
            {notifications.slice(0, 5).map((notif) => (
              <div
                key={notif.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs transition ${
                  notif.is_read
                    ? 'border-slate-100 bg-slate-50/50 text-slate-600'
                    : 'border-emerald-200/70 bg-emerald-50/40 text-slate-800'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {!notif.is_read && (
                      <span className="w-2 h-2 rounded-full bg-[#187055] shrink-0" />
                    )}
                    <span className="font-semibold text-slate-900">{notif.title}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(notif.created_at).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{notif.message}</p>
                </div>

                {!notif.is_read && (
                  <button
                    type="button"
                    disabled={busyNotifId === notif.id}
                    onClick={() => void handleMarkRead(notif.id)}
                    className="inline-flex items-center gap-1 self-start sm:self-center shrink-0 px-2.5 py-1 rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50 text-[11px] font-semibold text-[#072B20] transition disabled:opacity-50"
                  >
                    <Check className="w-3 h-3" />
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Search & Filter Pills */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <div className="relative w-full sm:flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events by title or location..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-transparent focus:border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#072B20]/10 text-slate-800 placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {(['Upcoming', 'Past', 'All'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTimeFilter(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                timeFilter === tab
                  ? 'bg-[#072B20] text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60'
              }`}
            >
              {tab}
              {tab === 'Upcoming' && !loading ? ` (${upcomingEvents.length})` : ''}
              {tab === 'Past' && !loading ? ` (${pastEvents.length})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-3.5">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-400">
            Loading events...
          </div>
        ) : displayedEvents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-400">
            No {timeFilter.toLowerCase()} events match your search.
          </div>
        ) : (
          displayedEvents.map((evt) => (
            <div
              key={evt.id}
              onClick={() => setSelectedEvent(evt)}
              className="group bg-white rounded-2xl border border-slate-200/80 p-5 hover:border-[#072B20]/30 hover:shadow-sm transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                      evt.status === 'Parents notified'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200/70'
                        : 'bg-sky-50 text-sky-800 border-sky-200/70'
                    }`}
                  >
                    {evt.status === 'Parents notified' ? 'Confirmed' : evt.status}
                  </span>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <CalendarDays className="w-3 h-3" />
                    {formatEventDate(evt.event_date)}
                  </span>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {evt.event_time}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 group-hover:text-[#072B20] transition">
                  {evt.title}
                </h3>

                {evt.description && (
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {evt.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/60">
                  <MapPin className="w-3 h-3 text-[#187055]" />
                  {evt.location}
                </span>
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#072B20]">
                  Details
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="parent-event-detail-title"
        >
          <div
            className="absolute inset-0 bg-[#072B20]/40 backdrop-blur-xs"
            onClick={() => setSelectedEvent(null)}
          />
          <div className="relative bg-white rounded-3xl w-full max-w-lg p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border bg-emerald-50 text-emerald-800 border-emerald-200/70">
                  {selectedEvent.status}
                </span>
                <h2
                  id="parent-event-detail-title"
                  className="text-xl font-bold text-slate-900"
                >
                  {selectedEvent.title}
                </h2>
                <p className="text-[11px] text-slate-400">Event ID: {selectedEvent.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 p-4 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#072B20]" />
                <span>{formatEventDate(selectedEvent.event_date)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#072B20]" />
                <span>{selectedEvent.event_time}</span>
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <MapPin className="w-4 h-4 text-[#072B20]" />
                <span>{selectedEvent.location}</span>
              </div>
            </div>

            <div className="pt-1 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {selectedEvent.description?.trim() ||
                'No additional description provided. Please contact the nursery office if you have questions about this event.'}
            </div>

            <div className="pt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="px-5 py-2 bg-[#072B20] hover:bg-[#0B3528] text-white text-xs font-semibold rounded-xl transition"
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
