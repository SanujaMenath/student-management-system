'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import {
  AlertTriangle,
  Eye,
  Pencil,
  Megaphone,
  Download,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createAdminAnnouncement,
  deleteAdminAnnouncement,
  getAdminAnnouncements,
  getAdminIncidentReports,
  getIncidentAttachmentDownloadUrl,
  updateAdminAnnouncement,
  updateAdminIncidentStatus,
} from '@/actions/communication';
import { getClasses } from '@/actions/students';
import type {
  IncidentReportItem,
  IncidentStatus,
  StaffAnnouncementItem,
} from '@/types/communication';

export default function AdminCommunicationPage() {
  const [activeTab, setActiveTab] = useState<'incidents' | 'announcements'>('incidents');
  const [reports, setReports] = useState<IncidentReportItem[]>([]);
  const [announcements, setAnnouncements] = useState<StaffAnnouncementItem[]>([]);
  const [incidentSearch, setIncidentSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | IncidentStatus>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | IncidentReportItem['incident_type']>('All');
  const [classFilter, setClassFilter] = useState('All');
  const [selectedIncident, setSelectedIncident] = useState<IncidentReportItem | null>(null);
  const [adminNotesDraft, setAdminNotesDraft] = useState('');
  const [notesSaving, setNotesSaving] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const notesSaveLock = useRef(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<StaffAnnouncementItem | null>(null);
  const [classes, setClasses] = useState<Array<{ id: number; name: string }>>([]);
  const [classesLoading, setClassesLoading] = useState(false);
  const [announcementError, setAnnouncementError] = useState<string | null>(null);
  const [announcementSuccess, setAnnouncementSuccess] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    Promise.all([getAdminIncidentReports(), getAdminAnnouncements()])
      .then(([reportsRes, annRows]) => {
        if (!active) return;
        if (reportsRes.success) {
          setReports(reportsRes.reports);
        } else if (reportsRes.error) {
          setErrorMsg(reportsRes.error);
        }
        setAnnouncements(annRows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleStatusChange = (reportId: string, status: IncidentStatus) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateAdminIncidentStatus({ reportId, status });
      if (!res.success) {
        setErrorMsg(res.error || 'Unable to update incident status.');
        return;
      }
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status } : r))
      );
      setSelectedIncident((current) => current?.id === reportId ? { ...current, status } : current);
    });
  };

  const openIncidentDetails = (report: IncidentReportItem) => {
    setSelectedIncident(report);
    setAdminNotesDraft(report.admin_notes || '');
    setNotesError(null);
    setNotesSaved(false);
  };

  const handleSaveAdminNotes = async () => {
    if (!selectedIncident || notesSaveLock.current) return;
    notesSaveLock.current = true;
    setNotesSaving(true);
    setNotesError(null);
    setNotesSaved(false);

    try {
      const trimmedNotes = adminNotesDraft.trim();
      const result = await updateAdminIncidentStatus({
        reportId: selectedIncident.id,
        status: selectedIncident.status,
        adminNotes: trimmedNotes,
      });
      if (!result.success) {
        setNotesError(result.error || 'Unable to save administrative notes. Please try again.');
        return;
      }

      const updatedReport = { ...selectedIncident, admin_notes: trimmedNotes || null };
      setReports((previous) => previous.map((report) =>
        report.id === updatedReport.id ? updatedReport : report
      ));
      setSelectedIncident(updatedReport);
      setAdminNotesDraft(trimmedNotes);
      setNotesSaved(true);
    } catch {
      setNotesError('Unable to save administrative notes. Please try again.');
    } finally {
      notesSaveLock.current = false;
      setNotesSaving(false);
    }
  };

  const handleDownloadAttachment = async (reportId: string) => {
    const res = await getIncidentAttachmentDownloadUrl(reportId);
    if (res.success && res.signedUrl) {
      window.open(res.signedUrl, '_blank', 'noopener,noreferrer');
    } else {
      setErrorMsg(res.error || 'Unable to download attachment.');
    }
  };

  const normalizedSearch = incidentSearch.trim().toLowerCase();
  const filteredReports = reports.filter((report) => {
    if (statusFilter !== 'All' && report.status !== statusFilter) return false;
    if (typeFilter !== 'All' && report.incident_type !== typeFilter) return false;
    if (classFilter !== 'All' && String(report.class_id) !== classFilter) return false;
    if (!normalizedSearch) return true;
    const searchableValues = [
      report.id,
      report.student_name,
      report.student_admission_number,
      report.class_name,
      report.staff_name,
      report.staff_id,
      report.reporter_profile_id,
      report.incident_type,
      report.incident_date,
      report.status,
      report.description,
      report.action_taken,
      report.admin_notes,
      report.attachment_name,
    ];
    return searchableValues.some((value) => value?.toLowerCase().includes(normalizedSearch));
  });
  const incidentClasses = Array.from(
    new Map(reports.map((report) => [String(report.class_id), report.class_name || 'Class'])).entries()
  ).sort((left, right) => left[1].localeCompare(right[1]));

  const handleCreateAnnouncement = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAnnouncementError(null);
    setAnnouncementSuccess(null);
    const fd = new FormData(e.currentTarget);
    if (editingAnnouncement) fd.set('id', editingAnnouncement.id);
    startTransition(async () => {
      const res = editingAnnouncement
        ? await updateAdminAnnouncement(fd)
        : await createAdminAnnouncement(fd);
      if (!res.success) {
        setAnnouncementError(res.error || `Failed to ${editingAnnouncement ? 'update' : 'publish'} announcement.`);
        return;
      }
      if (res.announcement) {
        if (editingAnnouncement) {
          setAnnouncements((previous) => previous.map((item) =>
            item.id === res.announcement?.id ? res.announcement! : item
          ));
          setAnnouncementSuccess('Announcement updated successfully.');
        } else {
          setAnnouncements((previous) => [res.announcement!, ...previous]);
          setAnnouncementSuccess('Announcement published successfully.');
        }
      }
      setEditingAnnouncement(null);
      setIsAnnouncementModalOpen(false);
    });
  };

  const loadAudienceClasses = async () => {
    setClassesLoading(true);
    try {
      const rows = await getClasses();
      setClasses(rows.map((item) => ({ id: item.id, name: item.name })));
      return true;
    } catch {
      setAnnouncementError('Unable to load class audiences. Please try again.');
      return false;
    } finally {
      setClassesLoading(false);
    }
  };

  const openNewAnnouncement = async () => {
    setAnnouncementError(null);
    setAnnouncementSuccess(null);
    setEditingAnnouncement(null);
    setIsAnnouncementModalOpen(true);
    await loadAudienceClasses();
  };

  const openEditAnnouncement = async (announcement: StaffAnnouncementItem) => {
    setAnnouncementError(null);
    setAnnouncementSuccess(null);
    setEditingAnnouncement(announcement);
    setIsAnnouncementModalOpen(true);
    await loadAudienceClasses();
  };

  const handleDeleteAnnouncement = (announcement: StaffAnnouncementItem) => {
    if (!window.confirm(`Delete “${announcement.title}”? This cannot be undone.`)) return;
    setAnnouncementError(null);
    setAnnouncementSuccess(null);
    setIsDeleting(announcement.id);
    startTransition(async () => {
      const result = await deleteAdminAnnouncement(announcement.id);
      if (!result.success) {
        setAnnouncementError(result.error || 'Unable to delete the announcement. Please try again.');
      } else {
        setAnnouncements((previous) => previous.filter((item) => item.id !== announcement.id));
        setAnnouncementSuccess('Announcement deleted.');
      }
      setIsDeleting(null);
    });
  };

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
            ADMINISTRATOR CONSOLE
          </p>
          <h1 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
            Communication & Incidents
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-0.5">
            Review teacher incident reports and publish school-wide announcements.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void openNewAnnouncement()}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
        >
          <Plus className="w-4 h-4" />
          New announcement
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-[13px] font-medium">
          {errorMsg}
        </div>
      )}
      {announcementError && <p role="alert" className="rounded-[12px] border border-red-200 bg-red-50 p-3 text-[13px] font-medium text-red-700">{announcementError}</p>}
      {announcementSuccess && <p role="status" aria-live="polite" className="rounded-[12px] border border-emerald-200 bg-emerald-50 p-3 text-[13px] font-medium text-emerald-800">{announcementSuccess}</p>}

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('incidents')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] text-[14px] font-semibold transition-colors ${
            activeTab === 'incidents'
              ? 'bg-[#187055] text-white'
              : 'bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Incident Reports ({reports.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('announcements')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] text-[14px] font-semibold transition-colors ${
            activeTab === 'announcements'
              ? 'bg-[#187055] text-white'
              : 'bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          Announcements ({announcements.length})
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-[16px] border border-[#D8E4DF] p-8 text-center text-[14px] text-[#6B7280]">
          Loading communication records...
        </div>
      ) : activeTab === 'incidents' ? (
        <div className="space-y-4">
          <section aria-label="Filter incident reports" className="grid gap-3 rounded-[16px] border border-[#D8E4DF] bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
            <label className="sm:col-span-2 xl:col-span-1">
              <span className="mb-1.5 block text-xs font-semibold text-[#374151]">Search incidents</span>
              <span className="flex items-center gap-2 rounded-[10px] border border-[#D8E4DF] px-3">
                <Search className="h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden="true" />
                <input
                  type="search"
                  value={incidentSearch}
                  onChange={(event) => setIncidentSearch(event.target.value)}
                  placeholder="Student, reporter, notes..."
                  aria-label="Search incident reports"
                  className="min-h-10 w-full bg-transparent text-sm outline-none"
                />
              </span>
            </label>
            <label>
              <span className="mb-1.5 block text-xs font-semibold text-[#374151]">Status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'All' | IncidentStatus)} className="min-h-10 w-full rounded-[10px] border border-[#D8E4DF] bg-white px-3 text-sm">
                <option value="All">All statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="Under Review">Under Review</option>
                <option value="Resolved">Resolved</option>
              </select>
            </label>
            <label>
              <span className="mb-1.5 block text-xs font-semibold text-[#374151]">Incident type</span>
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as 'All' | IncidentReportItem['incident_type'])} className="min-h-10 w-full rounded-[10px] border border-[#D8E4DF] bg-white px-3 text-sm">
                <option value="All">All types</option>
                <option value="Injury">Injury</option>
                <option value="Illness">Illness</option>
                <option value="Behavioral">Behavioral</option>
                <option value="Safety Concern">Safety Concern</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label>
              <span className="mb-1.5 block text-xs font-semibold text-[#374151]">Class</span>
              <select value={classFilter} onChange={(event) => setClassFilter(event.target.value)} className="min-h-10 w-full rounded-[10px] border border-[#D8E4DF] bg-white px-3 text-sm">
                <option value="All">All classes</option>
                {incidentClasses.map(([classId, className]) => <option key={classId} value={classId}>{className}</option>)}
              </select>
            </label>
          </section>
          {reports.length === 0 ? (
            <div className="bg-white rounded-[16px] border border-[#D8E4DF] p-8 text-center text-[14px] text-[#6B7280]">
              No incident reports submitted yet.
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="bg-white rounded-[16px] border border-[#D8E4DF] p-8 text-center text-[14px] text-[#6B7280]">
              No incident reports match your search and filters. Try changing or clearing the filters.
            </div>
          ) : (
            filteredReports.map((report) => (
              <div
                key={report.id}
                className="bg-white rounded-[16px] border border-[#D8E4DF] p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[12px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        {report.incident_type}
                      </span>
                      <span className="text-[12px] text-[#6B7280]">
                        {report.incident_date} · {report.class_name}
                      </span>
                    </div>
                    <h3 className="text-[16px] font-semibold text-[#111827] mt-1">
                      {report.student_name}
                    </h3>
                    <p className="text-[12px] text-[#6B7280]">
                      Reported by {report.staff_name || report.staff_id}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openIncidentDetails(report)}
                      aria-label={`View details for incident involving ${report.student_name}`}
                      className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#B8D3C8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#082F27] hover:bg-[#F5F8F7]"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />Details
                    </button>
                    {report.attachment_path && (
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(report.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#B8D3C8] bg-white text-[12px] font-semibold text-[#082F27] hover:bg-[#F5F8F7]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Attachment
                      </button>
                    )}
                    <select
                      aria-label={`Status for ${report.student_name}`}
                      value={report.status}
                      disabled={isPending}
                      onChange={(e) =>
                        handleStatusChange(report.id, e.target.value as IncidentStatus)
                      }
                      className="px-3 py-1.5 rounded-[10px] border border-[#D8E4DF] bg-[#F5F8F7] text-[12px] font-semibold text-[#082F27]"
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                </div>

                <p className="text-[14px] text-[#374151] leading-relaxed">
                  {report.description}
                </p>
                {report.action_taken && (
                  <p className="text-[13px] text-[#6B7280]">
                    <strong>Action taken:</strong> {report.action_taken}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.length === 0 ? (
            <div className="bg-white rounded-[16px] border border-[#D8E4DF] p-8 text-center text-[14px] text-[#6B7280]">
              No announcements published yet.
            </div>
          ) : (
            announcements.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-[16px] border border-[#D8E4DF] p-5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[#F5F8F7] border border-[#D8E4DF] text-[#187055]">
                      {item.category}
                    </span>
                    <span className="text-[12px] text-[#6B7280]">
                      Target: {item.target_class || 'All Classes'}
                    </span>
                  </div>
                  {item.is_important && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#082F27] text-white">
                      Pinned
                    </span>
                  )}
                </div>
                <h3 className="text-[16px] font-semibold text-[#111827]">{item.title}</h3>
                <p className="text-[14px] text-[#374151]">{item.content}</p>
                <div className="flex flex-wrap justify-end gap-2 border-t border-[#EEF2F0] pt-3">
                  <button
                    type="button"
                    onClick={() => void openEditAnnouncement(item)}
                    disabled={isPending}
                    aria-label={`Edit announcement: ${item.title}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border border-[#B8D3C8] px-3 text-xs font-semibold text-[#145C46] hover:bg-[#F5F8F7] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/40 disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAnnouncement(item)}
                    disabled={isPending || isDeleting === item.id}
                    aria-label={`Delete announcement: ${item.title}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {isDeleting === item.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F27]/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="incident-detail-title"
            className="max-h-[90vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-[16px] border border-[#D8E4DF] bg-white p-5 shadow-2xl sm:p-6"
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">Incident review · {selectedIncident.id}</p>
                <h2 id="incident-detail-title" className="mt-1 text-xl font-semibold text-[#082F27]">{selectedIncident.student_name}</h2>
              </div>
              <button type="button" aria-label="Close incident details" onClick={() => setSelectedIncident(null)} disabled={notesSaving} className="rounded-[10px] bg-[#F5F8F7] p-2 text-[#082F27] hover:bg-[#E8F0EC] disabled:opacity-50">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="font-semibold text-[#6B7280]">Incident type</dt><dd className="mt-0.5 text-[#111827]">{selectedIncident.incident_type}</dd></div>
              <div><dt className="font-semibold text-[#6B7280]">Status</dt><dd className="mt-0.5 text-[#111827]">{selectedIncident.status}</dd></div>
              <div><dt className="font-semibold text-[#6B7280]">Incident date</dt><dd className="mt-0.5 text-[#111827]">{selectedIncident.incident_date}</dd></div>
              <div><dt className="font-semibold text-[#6B7280]">Class</dt><dd className="mt-0.5 text-[#111827]">{selectedIncident.class_name || 'Class'} (ID: {selectedIncident.class_id})</dd></div>
              <div><dt className="font-semibold text-[#6B7280]">Student</dt><dd className="mt-0.5 text-[#111827]">{selectedIncident.student_name}{selectedIncident.student_admission_number ? ` · Admission ${selectedIncident.student_admission_number}` : ''}</dd></div>
              <div><dt className="font-semibold text-[#6B7280]">Student ID</dt><dd className="mt-0.5 break-all text-[#111827]">{selectedIncident.student_id}</dd></div>
              <div><dt className="font-semibold text-[#6B7280]">Reported by</dt><dd className="mt-0.5 text-[#111827]">{selectedIncident.staff_name || selectedIncident.staff_id}</dd></div>
              <div><dt className="font-semibold text-[#6B7280]">Staff ID</dt><dd className="mt-0.5 text-[#111827]">{selectedIncident.staff_id}</dd></div>
              <div className="sm:col-span-2"><dt className="font-semibold text-[#6B7280]">Reporter profile ID</dt><dd className="mt-0.5 break-all text-[#111827]">{selectedIncident.reporter_profile_id}</dd></div>
              <div><dt className="font-semibold text-[#6B7280]">Submitted</dt><dd className="mt-0.5 text-[#111827]">{new Date(selectedIncident.created_at).toLocaleString()}</dd></div>
              <div><dt className="font-semibold text-[#6B7280]">Last updated</dt><dd className="mt-0.5 text-[#111827]">{new Date(selectedIncident.updated_at).toLocaleString()}</dd></div>
              <div className="sm:col-span-2"><dt className="font-semibold text-[#6B7280]">Description</dt><dd className="mt-0.5 whitespace-pre-wrap break-words text-[#111827]">{selectedIncident.description}</dd></div>
              <div className="sm:col-span-2"><dt className="font-semibold text-[#6B7280]">Action taken by staff</dt><dd className="mt-0.5 whitespace-pre-wrap break-words text-[#111827]">{selectedIncident.action_taken?.trim() || 'None provided'}</dd></div>
            </dl>

            {selectedIncident.attachment_path && (
              <section className="rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] p-4" aria-label="Incident attachment">
                <h3 className="text-sm font-semibold text-[#082F27]">Attachment</h3>
                <p className="mt-1 break-words text-sm text-[#374151]">{selectedIncident.attachment_name || 'Incident attachment'}</p>
                <p className="mt-1 text-xs text-[#6B7280]">
                  {selectedIncident.attachment_size ? `${(selectedIncident.attachment_size / 1024).toFixed(1)} KB` : 'Size unavailable'}
                  {selectedIncident.attachment_mime_type ? ` · ${selectedIncident.attachment_mime_type}` : ''}
                </p>
                <button type="button" onClick={() => void handleDownloadAttachment(selectedIncident.id)} className="mt-3 inline-flex items-center gap-2 rounded-[10px] border border-[#B8D3C8] bg-white px-3 py-2 text-xs font-semibold text-[#082F27] hover:bg-[#E8F0EC]">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />Securely download attachment
                </button>
              </section>
            )}

            <section className="space-y-2 border-t border-[#E5E7EB] pt-4" aria-labelledby="incident-admin-notes-label">
              <label id="incident-admin-notes-label" htmlFor="incident-admin-notes" className="block text-sm font-semibold text-[#082F27]">Administrative notes</label>
              <textarea
                id="incident-admin-notes"
                value={adminNotesDraft}
                onChange={(event) => { setAdminNotesDraft(event.target.value); setNotesSaved(false); setNotesError(null); }}
                maxLength={5000}
                rows={5}
                disabled={notesSaving}
                placeholder="Add internal review notes..."
                aria-describedby="incident-admin-notes-help"
                className="w-full rounded-[12px] border border-[#D8E4DF] px-3.5 py-3 text-sm text-[#111827] outline-none focus:border-[#187055] focus:ring-2 focus:ring-[#187055]/20 disabled:bg-[#F5F8F7]"
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p id="incident-admin-notes-help" className="text-xs text-[#6B7280]">{adminNotesDraft.length}/5000 characters. Notes are visible to staff on their incident history.</p>
                <button type="button" onClick={() => void handleSaveAdminNotes()} disabled={notesSaving || isPending} className="inline-flex min-h-10 items-center justify-center rounded-[10px] bg-[#187055] px-4 text-sm font-semibold text-white hover:bg-[#145C46] disabled:cursor-not-allowed disabled:opacity-60">
                  {notesSaving ? 'Saving notes...' : 'Save notes'}
                </button>
              </div>
              {notesError && <p role="alert" className="rounded-[10px] border border-red-200 bg-red-50 p-3 text-sm text-red-700">{notesError}</p>}
              {notesSaved && <p role="status" aria-live="polite" className="rounded-[10px] border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Administrative notes saved.</p>}
            </section>
          </section>
        </div>
      )}

      {/* Create/Edit Announcement Modal */}
      {isAnnouncementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#082F27]/60 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-announcement-title"
            className="bg-white rounded-[16px] border border-[#D8E4DF] w-full max-w-lg p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h3 id="new-announcement-title" className="text-xl font-semibold text-[#111827]">
                {editingAnnouncement ? 'Edit Announcement' : 'Publish Announcement'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsAnnouncementModalOpen(false)}
                className="p-1.5 rounded-[12px] bg-[#F5F8F7] text-[#082F27]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form key={editingAnnouncement?.id || 'new-announcement'} onSubmit={handleCreateAnnouncement} className="space-y-4" aria-busy={isPending}>
              {announcementError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{announcementError}</p>}
              <div>
                <label htmlFor="announcement-title" className="block text-[12px] font-medium text-[#374151] mb-1.5">
                  Title *
                </label>
                <input
                  id="announcement-title"
                  type="text"
                  name="title"
                  required
                  maxLength={200}
                  defaultValue={editingAnnouncement?.title || ''}
                  disabled={isPending}
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="announcement-category" className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Category
                  </label>
                  <select
                    id="announcement-category"
                    name="category"
                    defaultValue={editingAnnouncement?.category || 'General'}
                    disabled={isPending}
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white"
                  >
                    <option value="General">General</option>
                    <option value="Event reminder">Event reminder</option>
                    <option value="Academic">Academic</option>
                    <option value="Finance">Finance</option>
                    <option value="Holiday">Holiday</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="announcement-audience" className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Target Audience
                  </label>
                  <select
                    id="announcement-audience"
                    name="target_class"
                    defaultValue={editingAnnouncement?.target_class || 'All Classes'}
                    required
                    disabled={classesLoading || isPending}
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
                  >
                    <option value="All Classes">All Classes</option>
                    <option value="Staff">Staff</option>
                    <option value="Parents">Parents</option>
                    {classes.map((classOption) => (
                      <option key={classOption.id} value={classOption.name}>{classOption.name}</option>
                    ))}
                    {editingAnnouncement?.target_class &&
                      !['All Classes', 'Staff', 'Parents'].includes(editingAnnouncement.target_class) &&
                      !classes.some((classOption) => classOption.name === editingAnnouncement.target_class) && (
                        <option value={editingAnnouncement.target_class}>{editingAnnouncement.target_class} (existing)</option>
                      )}
                  </select>
                  {classesLoading && <p role="status" className="mt-1 text-xs text-[#6B7280]">Loading classes...</p>}
                </div>
              </div>

              <div>
                <label htmlFor="announcement-content" className="block text-[12px] font-medium text-[#374151] mb-1.5">
                  Message Content *
                </label>
                <textarea
                  id="announcement-content"
                  name="content"
                  rows={4}
                  required
                  maxLength={10000}
                  defaultValue={editingAnnouncement?.content || ''}
                  disabled={isPending}
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
                />
              </div>

              <label className="flex items-center gap-2 text-[14px] cursor-pointer">
                <input type="checkbox" name="is_important" defaultChecked={editingAnnouncement?.is_important || false} disabled={isPending} className="w-4 h-4 rounded" />
                <span>Pin as important announcement</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => { setIsAnnouncementModalOpen(false); setEditingAnnouncement(null); setAnnouncementError(null); }}
                  disabled={isPending}
                  className="px-4 py-2 rounded-[12px] border border-[#B8D3C8] bg-white text-[14px] font-semibold text-[#082F27]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold disabled:opacity-60"
                >
                  {isPending ? (editingAnnouncement ? 'Saving...' : 'Publishing...') : (editingAnnouncement ? 'Save changes' : 'Publish')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
