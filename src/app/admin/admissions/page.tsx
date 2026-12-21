'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  Phone,
  Mail,
  Plus,
  Search,
  Trash2,
  Upload,
  XCircle,
  X,
} from 'lucide-react';
import {
  getAdmissions,
  submitAdmission,
  updateAdmissionStatus,
  type AdmissionRecord,
  type AdmissionStatus,
} from '@/actions/admissions';
import {
  getCurrentAdmissionForm,
  removeAdmissionForm,
  saveAdmissionForm,
  type AdmissionFormInfo,
} from '@/actions/admission-forms';
import { createClient as createBrowserClient } from '@/lib/supabase/client';

type Status = AdmissionStatus;

const FORM_BUCKET = 'admission-forms';
const MAX_FORM_BYTES = 5 * 1024 * 1024;

const statusStyles: Record<Status, string> = {
  'Pending Review': 'bg-amber-50 text-amber-700 border-amber-200',
  'Interview Scheduled': 'bg-blue-50 text-blue-700 border-blue-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-600 border-red-200',
};

const filters: ('All' | Status)[] = ['All', 'Pending Review', 'Interview Scheduled', 'Approved', 'Rejected'];

const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const formatSize = (bytes: number | null) => {
  if (!bytes) return '';
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const inputClass =
  'w-full rounded-[12px] border border-[#D8E4DF] px-3.5 py-2.5 text-[14px] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]';

export default function AdminAdmissionsPage() {
  const [applications, setApplications] = useState<AdmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | Status>('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Admission form (PDF) card
  const [admissionForm, setAdmissionForm] = useState<AdmissionFormInfo | null>(null);
  const [formLoading, setFormLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [pdfMessage, setPdfMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const todayIso = new Date().toISOString().split('T')[0];

  const load = async () => {
    const rows = await getAdmissions();
    setApplications(rows);
    setLoading(false);
  };

  const loadForm = async () => {
    const form = await getCurrentAdmissionForm();
    setAdmissionForm(form);
    setFormLoading(false);
  };

  useEffect(() => {
    getAdmissions().then((rows) => {
      setApplications(rows);
      setLoading(false);
    });
    getCurrentAdmissionForm().then((form) => {
      setAdmissionForm(form);
      setFormLoading(false);
    });
  }, []);

  const counts = useMemo(() => {
    const c: Record<Status, number> = { 'Pending Review': 0, 'Interview Scheduled': 0, Approved: 0, Rejected: 0 };
    applications.forEach((a) => {
      if (a.status in c) c[a.status] += 1;
    });
    return c;
  }, [applications]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      const matchesStatus = filter === 'All' || a.status === filter;
      const matchesSearch =
        !q || a.child_name.toLowerCase().includes(q) || a.parent_name.toLowerCase().includes(q) || a.program.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [applications, filter, search]);

  const selected = applications.find((a) => a.id === selectedId) ?? null;

  const updateStatus = (id: number, status: Status) => {
    const previous = applications;
    setError(null);
    setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    startTransition(async () => {
      const res = await updateAdmissionStatus(id, status);
      if (res?.error) {
        setApplications(previous);
        setError(res.error);
      }
    });
  };

  const openAdd = () => {
    setFormError(null);
    setSuccessMessage(null);
    setShowAddModal(true);
  };

  const handleAddSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await submitAdmission(fd);
      if (res?.error) {
        setFormError(res.error);
        return;
      }
      setShowAddModal(false);
      setSuccessMessage('Application added successfully.');
      await load();
    });
  };

  const handlePdfChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPdfMessage(null);

    const looksLikePdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!looksLikePdf) {
      setPdfMessage({ type: 'error', text: 'Please choose a PDF file.' });
      return;
    }
    if (file.size > MAX_FORM_BYTES) {
      setPdfMessage({ type: 'error', text: 'The file is larger than 5 MB. Please compress it and try again.' });
      return;
    }

    setUploading(true);
    const supabase = createBrowserClient();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `forms/${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(FORM_BUCKET)
      .upload(path, file, { contentType: 'application/pdf', upsert: false });

    if (uploadError) {
      setPdfMessage({ type: 'error', text: uploadError.message });
      setUploading(false);
      return;
    }

    const res = await saveAdmissionForm({ filePath: path, fileName: file.name, fileSize: file.size });
    if (res?.error) {
      // Don't leave an orphan file behind
      await supabase.storage.from(FORM_BUCKET).remove([path]);
      setPdfMessage({ type: 'error', text: res.error });
      setUploading(false);
      return;
    }

    setPdfMessage({ type: 'success', text: 'Admission form uploaded. Visitors can now download it.' });
    await loadForm();
    setUploading(false);
  };

  const handleRemoveForm = () => {
    setPdfMessage(null);
    startTransition(async () => {
      const res = await removeAdmissionForm();
      if (res?.error) {
        setPdfMessage({ type: 'error', text: res.error });
        return;
      }
      setConfirmRemove(false);
      setPdfMessage({ type: 'success', text: 'Admission form removed.' });
      await loadForm();
    });
  };

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      {/* Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight">Admissions</h2>
          <p className="mt-1 text-[14px] text-[#6B7280]">Review applications and move them through the admission process.</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add application
        </button>
      </div>

      {error && <div className="rounded-[12px] border border-red-200 bg-red-50 p-3 text-[12px] font-medium text-red-600">{error}</div>}
      {successMessage && (
        <div className="flex items-center justify-between rounded-[12px] border border-emerald-200 bg-emerald-50 p-3 text-[12px] font-medium text-emerald-700">
          <span>{successMessage}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setSuccessMessage(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Admission form (PDF) card */}
      <div className="rounded-[16px] border border-[#D8E4DF] bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[#187055]">
              <FileText className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[16px] font-semibold text-[#111827]">Admission form for visitors</h3>
              {formLoading ? (
                <p className="mt-0.5 text-[14px] text-[#6B7280]">Loading...</p>
              ) : admissionForm ? (
                <p className="mt-0.5 break-all text-[14px] text-[#6B7280]">
                  <span className="font-medium text-[#374151]">{admissionForm.file_name}</span>
                  {admissionForm.file_size ? ` · ${formatSize(admissionForm.file_size)}` : ''} · uploaded {fmt(admissionForm.created_at)}
                </p>
              ) : (
                <p className="mt-0.5 text-[14px] text-[#6B7280]">
                  No form uploaded yet. Visitors will see &quot;not available yet&quot; on the admissions page.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {admissionForm && (
              <a
                href={admissionForm.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#B8D3C8] bg-white px-3.5 py-2 text-[14px] font-semibold text-[#082F27] transition-colors hover:bg-[#F5F8F7]"
              >
                <ExternalLink className="h-4 w-4" />
                View
              </a>
            )}
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#187055] px-3.5 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-[#145C46] disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading...' : admissionForm ? 'Replace PDF' : 'Upload PDF'}
            </button>
            {admissionForm && (
              <button
                type="button"
                disabled={uploading || isPending}
                onClick={() => {
                  setPdfMessage(null);
                  setConfirmRemove(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-[12px] border border-red-200 bg-red-50 px-3.5 py-2 text-[14px] font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handlePdfChosen}
              className="hidden"
            />
          </div>
        </div>

        <p className="mt-3 text-[12px] text-[#9CA3AF]">PDF only, up to 5 MB. Uploading a new file replaces the current one.</p>

        {confirmRemove && (
          <div className="mt-3 flex flex-col gap-3 rounded-[12px] border border-red-200 bg-red-50 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] font-medium text-red-700">
              Remove the current admission form? Visitors will no longer be able to download it.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                className="rounded-[12px] border border-[#B8D3C8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#082F27] hover:bg-[#F5F8F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleRemoveForm}
                className="rounded-[12px] bg-red-600 px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isPending ? 'Removing...' : 'Yes, remove'}
              </button>
            </div>
          </div>
        )}

        {pdfMessage && (
          <p
            className={`mt-3 rounded-[12px] border p-3 text-[12px] font-medium ${
              pdfMessage.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-600'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {pdfMessage.text}
          </p>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Pending review', value: counts['Pending Review'], icon: ClipboardList, tone: 'bg-amber-50 text-amber-600' },
          { label: 'Interviews', value: counts['Interview Scheduled'], icon: CalendarClock, tone: 'bg-blue-50 text-blue-600' },
          { label: 'Approved', value: counts.Approved, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'Rejected', value: counts.Rejected, icon: XCircle, tone: 'bg-red-50 text-red-600' },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-[16px] border border-[#D8E4DF] bg-white p-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-[12px] ${s.tone}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-2xl font-semibold text-[#111827]">{s.value}</div>
              <p className="text-[12px] font-medium text-[#6B7280]">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-[12px] px-4 py-2 text-[14px] font-semibold transition-colors ${
                filter === f
                  ? 'bg-[#187055] text-white'
                  : 'bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search child, parent or program..."
            className="w-full rounded-[12px] border border-[#D8E4DF] bg-white py-2.5 pl-11 pr-4 text-[14px] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-[16px] border border-[#D8E4DF] bg-white">
        <table className="w-full min-w-[720px] text-left text-[14px]">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F5F8F7]/60 text-[12px] font-medium uppercase tracking-wider text-[#6B7280]">
              <th className="px-5 py-3.5">Child</th>
              <th className="px-5 py-3.5">Program</th>
              <th className="px-5 py-3.5">Parent</th>
              <th className="px-5 py-3.5">Applied</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-[#6B7280]">
                  Loading applications...
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-[#6B7280]">
                  {applications.length === 0 ? 'No applications yet. Click "Add application" to create one.' : 'No applications found.'}
                </td>
              </tr>
            ) : (
              visible.map((a) => (
                <tr key={a.id} className="hover:bg-[#F5F8F7]/60 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-semibold text-[#111827]">{a.child_name}</div>
                    <div className="text-[12px] font-medium text-[#6B7280]">DOB {fmt(a.date_of_birth)}</div>
                  </td>
                  <td className="px-5 py-4 text-[#374151]">{a.program}</td>
                  <td className="px-5 py-4">
                    <div className="text-[#111827] font-medium">{a.parent_name}</div>
                    <div className="text-[12px] text-[#6B7280]">{a.parent_phone}</div>
                  </td>
                  <td className="px-5 py-4 text-[#374151]">{fmt(a.created_at)}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${statusStyles[a.status]}`}>{a.status}</span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedId(a.id)}
                      className="rounded-[12px] bg-white border border-[#B8D3C8] px-3.5 py-1.5 text-[14px] font-semibold text-[#082F27] hover:bg-[#F5F8F7] transition-colors"
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add application modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F27]/60 backdrop-blur-sm p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[16px] border border-[#D8E4DF] bg-white p-6 shadow-xl sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-2xl font-semibold text-[#111827]">Add application</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowAddModal(false)}
                className="rounded-[12px] p-2 bg-[#F5F8F7] text-[#082F27] hover:bg-[#E8F0EC] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">Child</p>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#374151]">Child&apos;s full name *</label>
                <input name="child_name" required placeholder="e.g. Amaya Perera" className={inputClass} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#374151]">Date of birth *</label>
                  <input type="date" name="date_of_birth" required max={todayIso} className={inputClass} />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#374151]">Program *</label>
                  <input name="program" required placeholder="e.g. Nursery (3 – 4 yrs)" className={inputClass} />
                </div>
              </div>

              <p className="pt-2 text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">Parent / guardian</p>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#374151]">Parent&apos;s full name *</label>
                <input name="parent_name" required placeholder="e.g. Nimal Perera" className={inputClass} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#374151]">Phone *</label>
                  <input type="tel" name="parent_phone" required placeholder="e.g. 0771234567" className={inputClass} />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#374151]">Email</label>
                  <input type="email" name="parent_email" placeholder="optional" className={inputClass} />
                </div>
              </div>

              {formError && (
                <p className="rounded-[12px] border border-red-200 bg-red-50 p-3 text-[12px] font-medium text-red-600">{formError}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] py-2.5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] py-2.5 transition-colors disabled:opacity-60"
                >
                  {isPending ? 'Saving...' : 'Save application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail panel */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#082F27]/60 backdrop-blur-sm">
          <aside className="flex h-full w-full max-w-md flex-col bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h3 className="text-2xl font-semibold text-[#111827]">{selected.child_name}</h3>
                <span className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${statusStyles[selected.status]}`}>
                  {selected.status}
                </span>
              </div>
              <button type="button" aria-label="Close" onClick={() => setSelectedId(null)} className="rounded-[12px] p-2 bg-[#F5F8F7] text-[#082F27] hover:bg-[#E8F0EC] transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto text-[14px]">
              <section>
                <h4 className="mb-2 text-[12px] font-medium uppercase tracking-wider text-[#6B7280]">Child</h4>
                <div className="space-y-2 rounded-[16px] border border-[#D8E4DF] bg-[#F5F8F7] p-5">
                  <div className="flex justify-between"><span className="text-[#6B7280]">Date of birth</span><span className="font-semibold text-[#111827]">{fmt(selected.date_of_birth)}</span></div>
                  <div className="flex justify-between"><span className="text-[#6B7280]">Program</span><span className="font-semibold text-[#111827]">{selected.program}</span></div>
                  <div className="flex justify-between"><span className="text-[#6B7280]">Applied on</span><span className="font-semibold text-[#111827]">{fmt(selected.created_at)}</span></div>
                </div>
              </section>
              <section>
                <h4 className="mb-2 text-[12px] font-medium uppercase tracking-wider text-[#6B7280]">Parent / guardian</h4>
                <div className="space-y-2.5 rounded-[16px] border border-[#D8E4DF] bg-[#F5F8F7] p-5">
                  <div className="font-semibold text-[#111827]">{selected.parent_name}</div>
                  <div className="flex items-center gap-2 text-[#374151]"><Phone className="h-4 w-4 text-[#6B7280]" />{selected.parent_phone}</div>
                  <div className="flex items-center gap-2 text-[#374151]"><Mail className="h-4 w-4 text-[#6B7280]" />{selected.parent_email ?? 'Not provided'}</div>
                </div>
              </section>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-2 border-t border-[#E5E7EB] pt-5 sm:grid-cols-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => updateStatus(selected.id, 'Interview Scheduled')}
                className="rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-60"
              >
                Schedule interview
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => updateStatus(selected.id, 'Approved')}
                className="rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-60"
              >
                Approve
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => updateStatus(selected.id, 'Rejected')}
                className="rounded-[12px] border border-red-200 bg-red-50 py-2.5 text-[14px] font-semibold text-red-600 hover:bg-red-100 transition-colors disabled:opacity-60"
              >
                Reject
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}