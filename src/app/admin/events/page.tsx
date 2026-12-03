'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  Search, 
  ChevronDown, 
  ArrowRight, 
  ShieldCheck, 
  ChevronRight, 
  Filter,
  X
} from 'lucide-react';

interface EventItem {
  id: string;
  name: string;
  date: string;
  time: string;
  location: string;
  status: 'Parents notified' | 'Scheduled' | 'Draft' | 'Planning';
}

const mockEvents: EventItem[] = [
  {
    id: 'EVT-032',
    name: "Little Artists' Day",
    date: '22 Mar 2025',
    time: '9:00 AM',
    location: 'Activity hall',
    status: 'Parents notified',
  },
  {
    id: 'EVT-033',
    name: 'Family Sports Morning',
    date: '05 Apr 2025',
    time: '8:30 AM',
    location: 'Community grounds',
    status: 'Scheduled',
  },
  {
    id: 'EVT-034',
    name: 'New Parent Orientation',
    date: '19 Apr 2025',
    time: '10:00 AM',
    location: 'Main classroom',
    status: 'Draft',
  },
  {
    id: 'EVT-035',
    name: 'Vesak Creative Day',
    date: '09 May 2025',
    time: '9:00 AM',
    location: 'Institute grounds',
    status: 'Planning',
  },
];

export default function AdminEventsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Filter logic
  const filteredEvents = useMemo(() => {
    return mockEvents.filter((event) => {
      const q = searchQuery.toLowerCase().trim();
      
      const matchesSearch = 
        q === '' ||
        event.name.toLowerCase().includes(q) ||
        event.id.toLowerCase().includes(q) ||
        event.location.toLowerCase().includes(q) ||
        event.status.toLowerCase().includes(q);

      const matchesStatus = 
        selectedStatus === 'All' || event.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [searchQuery, selectedStatus]);

  return (
    <div className="space-y-6 font-sans text-[#374151] pb-10">
      {/* Header Greeting & Context */}
      <div>
        <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
          ADMINISTRATOR CONSOLE
        </p>
        <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
          Good morning, Nadeesha
        </h2>
        <p className="text-[14px] text-[#6B7280] mt-1">
          Here&apos;s what is happening across Handahamy today.
        </p>
      </div>

      {/* Page Title & Create Event Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827] tracking-tight">
            Events
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-0.5">
            Plan events, manage participants and notify parents.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
        >
          Create event
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Main Event Data Table Card */}
      <div className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
        {/* Search & Filters Bar */}
        <div className="p-5 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events..."
              className="w-full pl-11 pr-4 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="appearance-none pl-4 pr-9 py-2.5 text-[14px] font-semibold rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors focus:outline-none focus:ring-2 focus:ring-[#187055]/20"
              >
                <option value="All">All statuses</option>
                <option value="Parents notified">Parents notified</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Draft">Draft</option>
                <option value="Planning">Planning</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
            </div>

            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] transition-colors"
            >
              <Filter className="w-4 h-4 text-[#082F27]" />
              Filters
            </button>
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
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    No events currently found. Click &quot;Create event&quot; to register your first record.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((evt) => (
                  <tr key={evt.id} className="hover:bg-[#F5F8F7]/70 transition-colors">
                    <td className="py-4 px-5 text-[#6B7280] font-medium text-[12px]">
                      {evt.id}
                    </td>
                    <td className="py-4 px-5 font-semibold text-[#111827]">
                      {evt.name}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {evt.date}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {evt.time}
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
                      <Link
                        href={`/admin/events/${evt.id}`}
                        className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#187055] hover:text-[#145C46] transition-colors"
                      >
                        View
                        <span className="text-[12px]">&gt;</span>
                      </Link>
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
              className="px-3 py-1.5 rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] disabled:opacity-50 text-[12px] font-semibold transition-colors"
              disabled
            >
              Previous
            </button>
            <button
              type="button"
              className="w-7 h-7 rounded-[12px] bg-[#187055] text-white font-semibold text-[12px] flex items-center justify-center"
            >
              1
            </button>
            <button
              type="button"
              className="w-7 h-7 rounded-[12px] hover:bg-[#F5F8F7] text-[#374151] text-[12px] font-medium flex items-center justify-center"
            >
              2
            </button>
            <button
              type="button"
              className="px-3 py-1.5 rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] text-[12px] font-semibold transition-colors"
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
            Changes to events are recorded in the system audit log.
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

          <div className="relative bg-white rounded-[16px] border border-[#D8E4DF] w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 pt-6 pb-4 border-b border-[#E5E7EB]">
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 p-1.5 bg-[#F5F8F7] hover:bg-[#E8F0EC] text-[#082F27] rounded-[12px] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              
              <p className="text-[12px] font-medium tracking-widest uppercase text-[#187055] mb-1">
                ADMIN PORTAL
              </p>
              <h3 className="text-2xl font-semibold text-[#111827]">Create event</h3>
              <p className="text-[14px] text-[#6B7280] mt-1">Complete the details below to continue.</p>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Event name</label>
                <input 
                  type="text" 
                  placeholder="Event name"
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] placeholder:text-[#9CA3AF] transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Date</label>
                  <div className="relative">
                    <input 
                      type="date" 
                      className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] transition-all [&::-webkit-calendar-picker-indicator]:opacity-50"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Start time</label>
                  <div className="relative">
                    <input 
                      type="time" 
                      className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] transition-all [&::-webkit-calendar-picker-indicator]:opacity-50"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Location</label>
                <input 
                  type="text" 
                  placeholder="Event location"
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] placeholder:text-[#9CA3AF] transition-all"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded border-[#D8E4DF] text-[#187055] focus:ring-[#187055] focus:ring-offset-0 cursor-pointer"
                  />
                  <span className="text-[14px] font-medium text-[#374151] group-hover:text-[#111827] transition-colors">
                    Notify parents after saving
                  </span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#E5E7EB] flex items-center justify-end gap-3 bg-[#F5F8F7]/50">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2.5 bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-5 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}