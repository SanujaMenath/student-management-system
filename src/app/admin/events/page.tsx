'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  Search,
  ChevronDown,
  ArrowRight,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  createEvent,
  getEvents,
  updateEventStatus,
  type EventRecord,
  type EventStatus,
} from '@/actions/events';

const PAGE_SIZE = 10;

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [page, setPage] = useState(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    getEvents()
      .then((rows) => {
        if (active) setEvents(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return events.filter((event) => {
      const matchesSearch =
        q === '' ||
        event.title.toLowerCase().includes(q) ||
        event.id.toLowerCase().includes(q) ||
        event.location.toLowerCase().includes(q) ||
        event.status.toLowerCase().includes(q);

      const matchesStatus =
        selectedStatus === 'All' || event.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [events, searchQuery, selectedStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedEvents = filteredEvents.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleCreateEvent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createEvent(fd);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }
      if (res?.event) {
        setEvents((prev) =>
          [...prev, res.event!].sort((a, b) =>
            a.event_date.localeCompare(b.event_date)
          )
        );
      }
      setIsModalOpen(false);
    });
  };

  const handleStatusUpdate = (id: string, status: EventStatus) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateEventStatus(id, status);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }
      setEvents((prev) =>
        prev.map((evt) => (evt.id === id ? { ...evt, status } : evt))
      );
      setSelectedEvent((prev) => (prev && prev.id === id ? { ...prev, status } : prev));
    });
  };

  return (
    <div className="space-y-6 font-sans text-[#374151] pb-10">
      {/* Page Title & Create Event Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
            ADMINISTRATOR CONSOLE
          </p>
          <h1 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
            Events
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-0.5">
            Plan institute events, manage schedules, and notify parents.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
        >
          Create event
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-[13px] font-medium">
          {errorMsg}
        </div>
      )}

      {/* Main Event Data Table Card */}
      <div className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
        {/* Search & Filters Bar */}
        <div className="p-5 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search events by title, ID, or location..."
              aria-label="Search events"
              className="w-full pl-11 pr-4 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
            />
          </div>

          <div className="relative w-full sm:w-auto">
            <select
              aria-label="Filter by event status"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(1);
              }}
              className="appearance-none w-full sm:w-auto pl-4 pr-9 py-2.5 text-[14px] font-semibold rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors focus:outline-none focus:ring-2 focus:ring-[#187055]/20"
            >
              <option value="All">All statuses</option>
              <option value="Parents notified">Parents notified</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Draft">Draft</option>
              <option value="Planning">Planning</option>
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
          </div>
        </div>

        {/* Events Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-t border-b border-[#E5E7EB] text-[12px] font-medium text-[#6B7280] uppercase tracking-wider bg-[#F5F8F7]/60">
                <th className="py-3 px-5">EVENT ID</th>
                <th className="py-3 px-5">EVENT</th>
                <th className="py-3 px-5">DATE</th>
                <th className="py-3 px-5">TIME</th>
                <th className="py-3 px-5">LOCATION</th>
                <th className="py-3 px-5">STATUS</th>
                <th className="py-3 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-[14px]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    Loading events...
                  </td>
                </tr>
              ) : paginatedEvents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    No events currently found. Click &quot;Create event&quot; to register a new event.
                  </td>
                </tr>
              ) : (
                paginatedEvents.map((evt) => (
                  <tr key={evt.id} className="hover:bg-[#F5F8F7]/70 transition-colors">
                    <td className="py-4 px-5 text-[#6B7280] font-medium text-[12px]">
                      {evt.id}
                    </td>
                    <td className="py-4 px-5 font-semibold text-[#111827]">
                      {evt.title}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {evt.event_date}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {evt.event_time}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {evt.location}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                          evt.status === 'Parents notified'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : evt.status === 'Scheduled' || evt.status === 'Planning'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-[#6B7280]'
                        }`}
                      >
                        {evt.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(evt)}
                        className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#187055] hover:text-[#145C46] transition-colors"
                      >
                        Manage
                        <span className="text-[12px]">&gt;</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="py-3.5 px-5 border-t border-[#E5E7EB] flex items-center justify-between text-[12px] font-medium text-[#6B7280]">
          <span>Showing {filteredEvents.length} records</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] disabled:opacity-50 text-[12px] font-semibold transition-colors"
            >
              Previous
            </button>
            <span className="px-2 text-[#374151]">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] disabled:opacity-50 text-[12px] font-semibold transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Audit Alert */}
      <div className="flex items-center gap-4 p-5 rounded-[16px] bg-white border border-[#D8E4DF]">
        <div className="text-[#187055] shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-[16px] font-semibold text-[#111827] leading-tight">
            Administrative access active
          </h4>
          <p className="text-[12px] sm:text-[14px] font-normal text-[#6B7280] mt-0.5">
            Published events appear automatically on the parent portal and AI assistant context.
          </p>
        </div>
      </div>

      {/* CREATE EVENT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div
            className="absolute inset-0 bg-[#082F27]/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsModalOpen(false)}
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-event-title"
            className="relative bg-white rounded-[16px] border border-[#D8E4DF] w-full max-w-lg shadow-2xl overflow-hidden"
          >
            <div className="px-6 pt-6 pb-4 border-b border-[#E5E7EB]">
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 p-1.5 bg-[#F5F8F7] hover:bg-[#E8F0EC] text-[#082F27] rounded-[12px] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <p className="text-[12px] font-medium tracking-widest uppercase text-[#187055] mb-1">
                ADMIN PORTAL
              </p>
              <h3 id="create-event-title" className="text-2xl font-semibold text-[#111827]">
                Create event
              </h3>
              <p className="text-[14px] text-[#6B7280] mt-1">
                Complete the details below to continue.
              </p>
            </div>

            <form onSubmit={handleCreateEvent}>
              <div className="px-6 py-5 space-y-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Event name *
                  </label>
                  <input
                    type="text"
                    name="title"
                    required
                    placeholder="Event name"
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] placeholder:text-[#9CA3AF]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                      Date *
                    </label>
                    <input
                      type="date"
                      name="event_date"
                      required
                      className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                      Start time
                    </label>
                    <input
                      type="text"
                      name="event_time"
                      defaultValue="9:00 AM"
                      placeholder="e.g. 9:00 AM"
                      className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Location *
                  </label>
                  <input
                    type="text"
                    name="location"
                    required
                    placeholder="Event location"
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] placeholder:text-[#9CA3AF]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Description
                  </label>
                  <textarea
                    name="description"
                    rows={2}
                    placeholder="Optional details for parents..."
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] placeholder:text-[#9CA3AF]"
                  />
                </div>

                <div className="pt-1">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      name="notify_parents"
                      className="w-4 h-4 rounded border-[#D8E4DF] text-[#187055]"
                    />
                    <span className="text-[14px] font-medium text-[#374151]">
                      Mark as &quot;Parents notified&quot; immediately
                    </span>
                  </label>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-[#E5E7EB] flex items-center justify-end gap-3 bg-[#F5F8F7]/50">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors disabled:opacity-60"
                >
                  {isPending ? 'Saving...' : 'Save event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Detail & Status Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#082F27]/60 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="manage-event-title"
            className="bg-white rounded-[16px] border border-[#D8E4DF] w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] font-medium text-[#6B7280]">{selectedEvent.id}</p>
                <h3 id="manage-event-title" className="text-xl font-semibold text-[#111827]">
                  {selectedEvent.title}
                </h3>
                <p className="text-[13px] text-[#6B7280]">
                  {selectedEvent.event_date} · {selectedEvent.event_time}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 rounded-[12px] bg-[#F5F8F7] text-[#082F27]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-[12px] bg-[#F5F8F7] p-4 border border-[#D8E4DF] space-y-2 text-[14px]">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Location</span>
                <span className="font-medium text-[#111827]">{selectedEvent.location}</span>
              </div>
              {selectedEvent.description && (
                <p className="text-[13px] text-[#374151] pt-2 border-t border-[#D8E4DF]">
                  {selectedEvent.description}
                </p>
              )}
            </div>

            <div>
              <p className="text-[12px] font-medium text-[#6B7280] mb-2">Update status</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  ['Parents notified', 'Scheduled', 'Draft', 'Planning'] as EventStatus[]
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleStatusUpdate(selectedEvent.id, st)}
                    className={`py-2 px-3 rounded-[10px] text-[13px] font-semibold border transition-colors ${
                      selectedEvent.status === st
                        ? 'bg-[#187055] border-[#187055] text-white'
                        : 'bg-white border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
