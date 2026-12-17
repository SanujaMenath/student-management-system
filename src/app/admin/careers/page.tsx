'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';

type CareerStatus =
  | 'Pending Review'
  | 'In Review'
  | 'Interview Scheduled'
  | 'Approved'
  | 'Rejected';

interface CareerApplication {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  position: string;
  cover_message: string;
  cv_original_name: string | null;
  cv_url: string | null;
  status: CareerStatus;
  created_at: string;
}

const statuses: CareerStatus[] = [
  'Pending Review',
  'In Review',
  'Interview Scheduled',
  'Approved',
  'Rejected',
];

export default function AdminCareersPage() {
  const [applications, setApplications] = useState<CareerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | CareerStatus>('All');
  const [selected, setSelected] = useState<CareerApplication | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
        });
        if (debouncedSearch) params.set('search', debouncedSearch);
        if (filter !== 'All') params.set('status', filter);

        const response = await fetch(`/api/careers?${params.toString()}`);
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load applications');
        setApplications(result.applications);
        setTotal(result.pagination?.total ?? 0);
        setTotalPages(result.pagination?.total_pages ?? 1);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load applications');
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [debouncedSearch, filter, limit, page, refreshKey]);

  async function updateStatus(id: string, status: CareerStatus) {
    const response = await fetch(`/api/careers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const result = await response.json();

    if (!response.ok) {
      setError(result.error || 'Unable to update application');
      return;
    }

    setApplications((current) =>
      current.map((application) =>
        application.id === id ? { ...application, status } : application
      )
    );
    setSelected((current) => (current?.id === id ? { ...current, status } : current));
    setRefreshKey((current) => current + 1);
  }

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      <div>
        <h1 className="text-3xl font-semibold text-[#082F27] tracking-tight">Career Applications</h1>
        <p className="mt-1 text-[14px] text-[#6B7280]">Review submissions and update application status.</p>
      </div>

      {error && (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-3 text-[12px] font-medium text-red-700">{error}</div>
      )}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['All', ...statuses] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setFilter(item);
                setPage(1);
              }}
              className={`rounded-[12px] px-4 py-2 text-[14px] font-semibold transition-colors ${
                filter === item
                  ? 'bg-[#187055] text-white'
                  : 'bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search applicant or position"
            className="w-full rounded-[12px] border border-[#D8E4DF] bg-white py-2.5 pl-11 pr-3 text-[14px] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-[16px] border border-[#D8E4DF] bg-white">
        <table className="w-full min-w-[760px] text-left text-[14px]">
          <thead className="border-b border-[#E5E7EB] bg-[#F5F8F7]/60 text-[12px] font-medium uppercase tracking-wider text-[#6B7280]">
            <tr>
              <th className="px-5 py-3.5">Applicant</th>
              <th className="px-5 py-3.5">Position</th>
              <th className="px-5 py-3.5">Applied</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {loading ? (
              <tr><td colSpan={5} className="px-5 py-10 text-center text-[#6B7280]">Loading applications...</td></tr>
            ) : applications.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-10 text-center text-[#6B7280]">No applications found.</td></tr>
            ) : applications.map((application) => (
              <tr key={application.id} className="hover:bg-[#F5F8F7]/70 transition-colors">
                <td className="px-5 py-4">
                  <div className="font-semibold text-[#111827]">{application.full_name}</div>
                  <div className="text-[12px] text-[#6B7280]">{application.email}</div>
                </td>
                <td className="px-5 py-4 text-[#374151]">{application.position}</td>
                <td className="px-5 py-4 text-[#374151]">{new Date(application.created_at).toLocaleDateString()}</td>
                <td className="px-5 py-4">
                  <select
                    value={application.status}
                    onChange={(event) => void updateStatus(application.id, event.target.value as CareerStatus)}
                    className="rounded-[12px] border border-[#D8E4DF] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20"
                  >
                    {statuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => setSelected(application)}
                    className="rounded-[12px] bg-white border border-[#B8D3C8] px-3.5 py-1.5 text-[14px] font-semibold text-[#082F27] hover:bg-[#F5F8F7] transition-colors"
                  >
                    Review
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-4 rounded-[16px] border border-[#D8E4DF] bg-white p-5 text-[12px] font-medium text-[#6B7280] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span>Rows per page</span>
          <select
            value={limit}
            onChange={(event) => {
              setLimit(Number(event.target.value));
              setPage(1);
            }}
            className="rounded-[12px] border border-[#D8E4DF] bg-white px-2.5 py-1.5 text-[#374151]"
          >
            {[10, 25, 50, 100].map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <span>
            {total === 0 ? '0 applications' : `${(page - 1) * limit + 1}-${Math.min(page * limit, total)} of ${total}`}
          </span>
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] px-3 py-1.5 text-[12px] font-semibold disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
          >
            Previous
          </button>
          <span>Page {page} of {Math.max(1, totalPages)}</span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] px-3 py-1.5 text-[12px] font-semibold disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
          >
            Next
          </button>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F27]/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-[16px] border border-[#D8E4DF] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-[#111827]">{selected.full_name}</h2>
                <p className="text-[14px] text-[#6B7280]">{selected.position}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded-[12px] bg-white border border-[#B8D3C8] px-3 py-1.5 text-[14px] font-semibold text-[#082F27] hover:bg-[#F5F8F7] transition-colors">Close</button>
            </div>
            <dl className="mt-5 space-y-3 text-[14px]">
              <div><dt className="text-[12px] font-medium text-[#6B7280]">Email</dt><dd className="text-[#374151]">{selected.email}</dd></div>
              <div><dt className="text-[12px] font-medium text-[#6B7280]">Phone</dt><dd className="text-[#374151]">{selected.phone}</dd></div>
              <div><dt className="text-[12px] font-medium text-[#6B7280]">Cover message</dt><dd className="whitespace-pre-wrap text-[#374151]">{selected.cover_message}</dd></div>
            </dl>
            {selected.cv_url && (
              <a
                href={selected.cv_url}
                target="_blank"
                rel="noreferrer"
                className="mt-5 flex items-center justify-center gap-2 rounded-[12px] bg-[#187055] hover:bg-[#145C46] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors"
              >
                Open CV <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
