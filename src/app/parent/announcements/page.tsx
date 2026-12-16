'use client';

import { useState, useMemo } from 'react';
import { 
  Search, 
  Bell, 
  Calendar, 
  Pin, 
  ChevronRight,
  X 
} from 'lucide-react';

interface AnnouncementItem {
  id: string;
  title: string;
  category: 'Event reminder' | 'Academic' | 'Finance' | 'General';
  content: string;
  targetClass: string;
  date: string;
  isImportant: boolean;
}

const mockAnnouncements: AnnouncementItem[] = [
  {
    id: 'ANN-001',
    title: "Little Artists' Day — Materials Checklist",
    category: 'Event reminder',
    content:
      "Dear Parents, please ensure your child brings an apron and a labeled water bottle for Little Artists' Day this Saturday at 9:00 AM in the Activity Hall. All art supplies will be provided by the institute.",
    targetClass: 'Bright Beginners',
    date: 'Yesterday',
    isImportant: true,
  },
  {
    id: 'ANN-002',
    title: 'Term 1 Fee Payment Reminder',
    category: 'Finance',
    content:
      'Kindly note that Term 1 fee balances are due on or before 28 March. You can view your remaining balance and upload bank transfer slips directly under the Fees & payments tab.',
    targetClass: 'All Classes',
    date: '15 Mar 2025',
    isImportant: false,
  },
  {
    id: 'ANN-003',
    title: 'New Tracing Worksheets (Letters A–D)',
    category: 'Academic',
    content:
      'New printable and interactive tracing worksheets for English Letters A–D have been added to the Learning Management section for Bright Beginners.',
    targetClass: 'Bright Beginners',
    date: '12 Mar 2025',
    isImportant: false,
  },
];

function getCategoryBadge(category: AnnouncementItem['category']) {
  switch (category) {
    case 'Event reminder':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200/70';
    case 'Finance':
      return 'bg-amber-50 text-amber-900 border-amber-200/80';
    case 'Academic':
      return 'bg-sky-50 text-sky-800 border-sky-200/70';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export default function ParentAnnouncementsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementItem | null>(null);

  const filteredAnnouncements = useMemo(() => {
    return mockAnnouncements.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q);
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="space-y-6 font-sans text-[#374151] pb-10">
      {/* Header */}
      <div>
        <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
          PARENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
          Announcements
        </h1>
        <p className="text-[14px] text-[#6B7280] mt-1">
          Stay updated with notices, class updates, and reminders from Handahamy.
        </p>
      </div>

      {/* Search & Category Pills */}
      <div className="bg-white rounded-[16px] border border-[#D8E4DF] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:flex-1">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search announcements..."
            className="w-full pl-11 pr-4 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['All', 'Event reminder', 'Academic', 'Finance'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-[12px] text-[14px] font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#187055] text-white'
                  : 'bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Announcements Card List */}
      <div className="space-y-4">
        {filteredAnnouncements.length === 0 ? (
          <div className="bg-white rounded-[16px] border border-[#D8E4DF] p-5 text-center text-[14px] text-[#6B7280]">
            No announcements match your search or filter.
          </div>
        ) : (
          filteredAnnouncements.map((item) => (
            <div
              key={item.id}
              onClick={() => setSelectedAnnouncement(item)}
              className="group bg-white rounded-[16px] border border-[#D8E4DF] p-5 hover:border-[#B8D3C8] transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {item.isImportant && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[#082F27] text-white">
                      <Pin className="w-3 h-3" />
                      Pinned
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-medium border ${getCategoryBadge(
                      item.category
                    )}`}
                  >
                    {item.category}
                  </span>
                  <span className="text-[12px] font-medium text-[#6B7280] flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {item.date}
                  </span>
                </div>

                <h3 className="text-[16px] font-semibold text-[#111827] group-hover:text-[#187055] transition-colors">
                  {item.title}
                </h3>
                <p className="text-[12px] sm:text-[14px] font-normal text-[#6B7280] line-clamp-2 leading-relaxed">
                  {item.content}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E5E7EB]">
                <span className="text-[12px] font-medium text-[#6B7280] bg-[#F5F8F7] px-2.5 py-1 rounded-[12px] border border-[#D8E4DF]">
                  {item.targetClass}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[14px] font-semibold text-[#187055]">
                  Read
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Full Announcement Modal */}
      {selectedAnnouncement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#082F27]/60 backdrop-blur-sm"
            onClick={() => setSelectedAnnouncement(null)}
          />
          <div className="relative bg-white rounded-[16px] w-full max-w-lg p-6 shadow-2xl border border-[#D8E4DF] space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-medium border ${getCategoryBadge(
                    selectedAnnouncement.category
                  )}`}
                >
                  {selectedAnnouncement.category}
                </span>
                <h2 className="text-2xl font-semibold text-[#111827]">
                  {selectedAnnouncement.title}
                </h2>
                <p className="text-[12px] font-medium text-[#6B7280]">
                  Posted {selectedAnnouncement.date} • Audience: {selectedAnnouncement.targetClass}
                </p>
              </div>
              <button
                onClick={() => setSelectedAnnouncement(null)}
                className="p-2 rounded-[12px] bg-[#F5F8F7] hover:bg-[#E8F0EC] text-[#082F27] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-3 border-t border-[#E5E7EB] text-[14px] text-[#374151] leading-relaxed whitespace-pre-line">
              {selectedAnnouncement.content}
            </div>

            <div className="pt-3 flex justify-end">
              <button
                onClick={() => setSelectedAnnouncement(null)}
                className="px-5 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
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