"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Calendar, Pin, ChevronRight, X, Loader2 } from "lucide-react";
import { getParentAnnouncements } from "@/actions/children";

interface AnnouncementItem {
  id: string;
  title: string;
  category: "Event reminder" | "Academic" | "Finance" | "General";
  content: string;
  targetClass: string;
  date: string;
  isImportant: boolean;
}

type RawAnnouncement = {
  id?: string | number;
  title?: string | null;
  category?: string | null;
  content?: string | null;
  message?: string | null;
  body?: string | null;
  target_class?: string | null;
  target_audience?: string | null;
  audience?: string | null;
  classes?: { name?: string | null } | null;
  created_at?: string | null;
  published_at?: string | null;
  is_important?: boolean | null;
  is_pinned?: boolean | null;
};

function normalizeCategory(raw?: string | null): AnnouncementItem["category"] {
  const val = (raw ?? "").toLowerCase().trim();
  if (val.includes("event")) return "Event reminder";
  if (val.includes("academic")) return "Academic";
  if (val.includes("finance") || val.includes("fee")) return "Finance";
  return "General";
}

function formatDate(raw?: string | null): string {
  if (!raw) return "Recently";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function mapAnnouncement(
  row: RawAnnouncement,
  index: number,
): AnnouncementItem {
  return {
    id: String(row.id ?? `ann-${index}`),
    title: row.title?.trim() || "Announcement",
    category: normalizeCategory(row.category),
    content: row.content ?? row.message ?? row.body ?? "",
    targetClass:
      row.classes?.name ??
      row.target_class ??
      row.target_audience ??
      row.audience ??
      "All Classes",
    date: formatDate(row.published_at ?? row.created_at),
    isImportant: Boolean(row.is_pinned ?? row.is_important),
  };
}

function getCategoryBadge(category: AnnouncementItem["category"]) {
  switch (category) {
    case "Event reminder":
      return "bg-emerald-50 text-emerald-800 border-emerald-200/70";
    case "Finance":
      return "bg-amber-50 text-amber-900 border-amber-200/80";
    case "Academic":
      return "bg-sky-50 text-sky-800 border-sky-200/70";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export default function ParentAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<AnnouncementItem | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAnnouncements() {
      try {
        const result = await getParentAnnouncements();
        if (!active) return;

        const rows = Array.isArray(result) ? result : [];
        setAnnouncements(
          (rows as RawAnnouncement[]).map((row, idx) =>
            mapAnnouncement(row, idx),
          ),
        );

        setAnnouncements(rows.map((row, idx) => mapAnnouncement(row, idx)));
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load announcements.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadAnnouncements();

    return () => {
      active = false;
    };
  }, []);

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === "" ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q);
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [announcements, searchQuery, selectedCategory]);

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
          Stay updated with notices, class updates, and reminders from
          Handahamy.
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
          {["All", "Event reminder", "Academic", "Finance", "General"].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-[12px] text-[14px] font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? "bg-[#187055] text-white"
                    : "bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]"
                }`}
              >
                {cat}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="rounded-[12px] bg-red-50 border border-red-200 px-4 py-3 text-[14px] text-red-700"
        >
          {error}
        </div>
      )}

      {/* Announcements Card List */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-[16px] border border-[#D8E4DF] p-8 flex items-center justify-center gap-2 text-[14px] text-[#6B7280]">
            <Loader2 className="w-4 h-4 animate-spin text-[#187055]" />
            Loading announcements...
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="bg-white rounded-[16px] border border-[#D8E4DF] p-5 text-center text-[14px] text-[#6B7280]">
            {announcements.length === 0
              ? "No announcements have been posted yet."
              : "No announcements match your search or filter."}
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
                      item.category,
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
                    selectedAnnouncement.category,
                  )}`}
                >
                  {selectedAnnouncement.category}
                </span>
                <h2 className="text-2xl font-semibold text-[#111827]">
                  {selectedAnnouncement.title}
                </h2>
                <p className="text-[12px] font-medium text-[#6B7280]">
                  Posted {selectedAnnouncement.date} • Audience:{" "}
                  {selectedAnnouncement.targetClass}
                </p>
              </div>
              <button
                type="button"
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
                type="button"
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
