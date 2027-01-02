'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  ClipboardList,
  Clock3,
  Download,
  Megaphone,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  type LucideIcon,
} from 'lucide-react';
import {
  getStaffAnnouncements,
  getStaffAssignedStudentsForIncidents,
  getIncidentAttachmentDownloadUrl,
  getStaffIncidentReports,
  getStaffNotices,
  getStaffNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  submitIncidentReport,
} from '@/actions/communication';
import type {
  AssignedStudentOption,
  IncidentReportItem,
  IncidentType,
  StaffAnnouncementItem,
  StaffNotificationItem,
  StaffNoticeItem,
} from '@/types/communication';

type CommunicationTab =
  | 'announcements'
  | 'notices'
  | 'notifications'
  | 'report-incident'
  | 'incident-history';

const tabs: { id: CommunicationTab; label: string; icon: LucideIcon }[] = [
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'notices', label: 'Notices', icon: MessageSquareText },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'report-incident', label: 'Report an Incident', icon: ShieldAlert },
  { id: 'incident-history', label: 'Incident History', icon: ClipboardList },
];

type StaffCommunicationItem = StaffAnnouncementItem | StaffNoticeItem;

function formatPublishedDate(value: string | null): string {
  if (!value) return 'Publication date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Publication date unavailable';
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function StaffCommunicationFeed({ kind }: { kind: 'announcements' | 'notices' }) {
  const [items, setItems] = useState<StaffCommunicationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [reloadKey, setReloadKey] = useState(0);
  const title = kind === 'announcements' ? 'Announcements' : 'Notices';
  const description = kind === 'announcements'
    ? 'Institute-wide and class-targeted updates relevant to your assigned classes.'
    : 'Administrative circulars, guidelines, term dates, and other notices for staff.';

  useEffect(() => {
    let active = true;

    const loadItems = async () => {
      try {
        if (kind === 'announcements') {
          const result = await getStaffAnnouncements();
          if (!active) return;
          if (!result.success) {
            setError(result.error || 'Unable to load announcements. Please try again.');
            setItems([]);
          } else {
            setItems(result.announcements);
          }
        } else {
          const result = await getStaffNotices();
          if (!active) return;
          if (!result.success) {
            setError(result.error || 'Unable to load notices. Please try again.');
            setItems([]);
          } else {
            setItems(result.notices);
          }
        }
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : `Unable to load ${title.toLowerCase()}. Please try again.`
        );
        setItems([]);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadItems();
    return () => {
      active = false;
    };
  }, [kind, reloadKey, title]);

  const eligibleItems = useMemo(() => {
    if (kind !== 'notices') return items;

    const allowedCategories = new Set(['academic', 'finance', 'holiday']);
    return items.filter((item) =>
      allowedCategories.has(item.category.trim().toLocaleLowerCase())
    );
  }, [items, kind]);

  const categories = useMemo(
    () => [...new Set(eligibleItems.map((item) => item.category).filter(Boolean))].sort(),
    [eligibleItems]
  );

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return eligibleItems.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const matchesSearch =
        !query ||
        item.title.toLocaleLowerCase().includes(query) ||
        item.content.toLocaleLowerCase().includes(query) ||
        item.category.toLocaleLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [eligibleItems, search, selectedCategory]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-7">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#187055] uppercase">
          {kind === 'announcements' ? 'Shared updates' : 'Guidance and circulars'}
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#082F27]">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-[#6B7280]">{description}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="relative block">
          <span className="sr-only">Search {title.toLowerCase()}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Search ${title.toLowerCase()}...`}
            className="min-h-11 w-full rounded-xl border border-[#D8E4DF] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#374151] outline-hidden placeholder:text-[#9CA3AF] focus:border-[#187055] focus-visible:ring-2 focus-visible:ring-[#187055]/20"
          />
        </label>
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-[#D8E4DF] bg-white px-3 text-xs font-medium text-[#6B7280]">
          <span className="sr-only">Filter by category</span>
          <span aria-hidden="true">Category</span>
          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            className="min-w-28 bg-transparent py-2 text-sm text-[#374151] outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/20"
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </label>
      </div>

      {isLoading ? (
        <div className="space-y-3" role="status" aria-live="polite" aria-label={`Loading ${title.toLowerCase()}`}>
          {[0, 1, 2].map((row) => (
            <div key={row} className="animate-pulse rounded-2xl border border-[#D8E4DF] p-5">
              <div className="h-3 w-24 rounded bg-[#E8F0EC]" />
              <div className="mt-3 h-5 w-2/3 rounded bg-[#E8F0EC]" />
              <div className="mt-3 h-3 w-full rounded bg-[#F0F4F2]" />
              <div className="mt-2 h-3 w-4/5 rounded bg-[#F0F4F2]" />
            </div>
          ))}
          <span className="sr-only">Loading {title.toLowerCase()}...</span>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5" role="alert">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-red-900">Could not load {title.toLowerCase()}</h3>
              <p className="mt-1 break-words text-sm text-red-800">{error}</p>
              <button
                type="button"
                onClick={retry}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-800 hover:bg-red-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500/40"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-[#C7D9D0] bg-[#F8FAF9] px-5 py-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F0EC] text-[#187055]">
            {kind === 'announcements' ? <Megaphone className="h-5 w-5" aria-hidden="true" /> : <MessageSquareText className="h-5 w-5" aria-hidden="true" />}
          </div>
          <h3 className="mt-4 text-sm font-semibold text-[#082F27]">
            {eligibleItems.length === 0 ? `No ${title.toLowerCase()} yet` : 'No matching items'}
          </h3>
          <p className="mt-1 max-w-md text-xs leading-5 text-[#6B7280]">
            {eligibleItems.length === 0
              ? `There are currently no ${title.toLowerCase()} available for your assigned classes.`
              : 'Try a different search term or category filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3" aria-live="polite">
          <p className="text-xs font-medium text-[#6B7280]">
            Showing {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
          </p>
          {filteredItems.map((item) => (
            <article key={item.id} className="rounded-2xl border border-[#D8E4DF] bg-white p-4 transition-colors hover:border-[#B8D3C8] sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#E8F0EC] px-2.5 py-1 text-[11px] font-semibold text-[#187055]">
                  {item.category}
                </span>
                {item.is_important && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                    <Star className="h-3 w-3 fill-current" aria-hidden="true" /> Important
                  </span>
                )}
              </div>
              <h3 className="mt-3 text-base font-semibold leading-6 text-[#082F27]">{item.title}</h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#52615B]">{item.content}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#EEF2F0] pt-3 text-xs text-[#6B7280]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatPublishedDate(item.published_at)}
                </span>
                {item.published_by && <span>Posted by {item.published_by}</span>}
                {item.target_class && <span>Audience: {item.target_class}</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function AnnouncementsPanel() {
  return <StaffCommunicationFeed kind="announcements" />;
}

function NoticesPanel() {
  return <StaffCommunicationFeed kind="notices" />;
}

function NotificationsPanel() {
  const [notifications, setNotifications] = useState<StaffNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isUnavailable, setIsUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    const loadNotifications = async () => {
      setIsLoading(true);
      setError(null);
      setIsUnavailable(false);
      try {
        const result = await getStaffNotifications();
        if (!active) return;
        if (result.unavailable) {
          setIsUnavailable(true);
          setNotifications([]);
          setUnreadCount(0);
        } else if (!result.success) {
          setError(result.error || 'Unable to load notifications. Please try again.');
          setNotifications([]);
          setUnreadCount(0);
        } else {
          setNotifications(result.notifications);
          setUnreadCount(result.unreadCount);
        }
      } catch {
        if (!active) return;
        setError('Unable to load notifications. Please try again.');
        setNotifications([]);
        setUnreadCount(0);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadNotifications();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const markOneRead = async (notification: StaffNotificationItem) => {
    if (pendingId || isMarkingAll || notification.is_read) return;
    setPendingId(notification.id);
    setMutationError(null);
    setLiveMessage('');
    try {
      const result = await markNotificationAsRead(notification.id);
      if (!result.success) {
        setMutationError(result.error || 'Unable to update the notification. Please try again.');
        return;
      }
      setNotifications((current) => current.map((item) =>
        item.id === notification.id ? { ...item, is_read: true } : item
      ));
      setUnreadCount((current) => Math.max(0, current - 1));
      setLiveMessage('Notification marked as read.');
      window.dispatchEvent(new Event('staff-notifications-updated'));
    } catch {
      setMutationError('Unable to update the notification. Please try again.');
    } finally {
      setPendingId(null);
    }
  };

  const markAllRead = async () => {
    if (isMarkingAll || pendingId || unreadCount === 0) return;
    setIsMarkingAll(true);
    setMutationError(null);
    setLiveMessage('');
    try {
      const result = await markAllNotificationsAsRead();
      if (!result.success) {
        setMutationError(result.error || 'Unable to update notifications. Please try again.');
        return;
      }
      setNotifications((current) => current.map((item) => ({ ...item, is_read: true })));
      setUnreadCount(0);
      setLiveMessage('All notifications marked as read.');
      window.dispatchEvent(new Event('staff-notifications-updated'));
    } catch {
      setMutationError('Unable to update notifications. Please try again.');
    } finally {
      setIsMarkingAll(false);
    }
  };

  const retry = () => setReloadKey((key) => key + 1);

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-7">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#187055] uppercase">Personal updates</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#082F27]">Notifications</h2>
          <p className="mt-1 text-sm leading-6 text-[#6B7280]">
            Review system and personal notifications addressed to your staff account.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-[#52615B]" aria-label={`${unreadCount} unread notifications`}>
            {unreadCount} unread
          </span>
          <button
            type="button"
            onClick={markAllRead}
            disabled={unreadCount === 0 || isLoading || isUnavailable || isMarkingAll || pendingId !== null}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#B8D3C8] px-3 py-2 text-xs font-semibold text-[#145C46] hover:bg-[#F5F8F7] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            {isMarkingAll ? 'Marking...' : 'Mark all as read'}
          </button>
        </div>
      </header>

      <div className="sr-only" role="status" aria-live="polite">{liveMessage}</div>
      {mutationError && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{mutationError}</p>}

      {isLoading ? (
        <div className="rounded-2xl border border-[#D8E4DF] bg-[#F8FAF9] p-6 text-sm text-[#52615B]" role="status" aria-live="polite">
          Loading notifications...
        </div>
      ) : isUnavailable ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5" role="status" aria-live="polite">
          <h3 className="font-semibold text-amber-950">Notifications are unavailable</h3>
          <p className="mt-1 text-sm text-amber-900">The notification service is not configured yet. Please try again later.</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5" role="alert">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-red-900">Could not load notifications</h3>
              <p className="mt-1 text-sm text-red-800">{error}</p>
              <button type="button" onClick={retry} className="mt-4 min-h-10 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-800 hover:bg-red-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500/40">
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-[#C7D9D0] bg-[#F8FAF9] px-5 py-10 text-center">
          <Bell className="h-6 w-6 text-[#187055]" aria-hidden="true" />
          <h3 className="mt-3 text-sm font-semibold text-[#082F27]">You’re all caught up</h3>
          <p className="mt-1 text-sm text-[#6B7280]">You don’t have any notifications right now.</p>
        </div>
      ) : (
        <div className="space-y-3" aria-label="Your notifications">
          {notifications.map((notification) => (
            <article key={notification.id} className={`rounded-2xl border p-4 sm:p-5 ${notification.is_read ? 'border-[#D8E4DF] bg-white' : 'border-[#B8D3C8] bg-[#F8FCFA]'}`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#082F27]">{notification.title}</h3>
                    {!notification.is_read && <span className="rounded-full bg-[#E8F0EC] px-2 py-0.5 text-[11px] font-semibold text-[#145C46]">Unread</span>}
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#52615B]">{notification.message}</p>
                  <p className="mt-3 text-xs text-[#6B7280]">
                    {new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(notification.created_at))}
                    <span className="mx-2" aria-hidden="true">·</span>{notification.type}
                  </p>
                </div>
                {!notification.is_read && (
                  <button
                    type="button"
                    onClick={() => void markOneRead(notification)}
                    disabled={pendingId !== null || isMarkingAll}
                    aria-label={`Mark notification “${notification.title}” as read`}
                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-[#B8D3C8] bg-white px-3 py-2 text-xs font-semibold text-[#145C46] hover:bg-[#F5F8F7] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/40 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {pendingId === notification.id ? 'Updating...' : 'Mark as read'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ReportIncidentPanel() {
  const [students, setStudents] = useState<AssignedStudentOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [isLoadingStudents, setIsLoadingStudents] = useState(true);
  const [studentsError, setStudentsError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    let active = true;
    const loadStudents = async () => {
      setIsLoadingStudents(true);
      setStudentsError(null);
      try {
        const result = await getStaffAssignedStudentsForIncidents();
        if (!active) return;
        if (!result.success) {
          setStudentsError(result.error || 'Unable to load assigned students. Please try again.');
          setStudents([]);
        } else {
          setStudents(result.students);
        }
      } catch {
        if (!active) return;
        setStudentsError('Unable to load assigned students. Please try again.');
        setStudents([]);
      } finally {
        if (active) setIsLoadingStudents(false);
      }
    };
    void loadStudents();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const classes = useMemo(() => {
    const classById = new Map<number, string>();
    for (const student of students) classById.set(student.class_id, student.class_name);
    return [...classById.entries()].map(([id, name]) => ({ id, name }));
  }, [students]);
  const visibleStudents = selectedClassId
    ? students.filter((student) => String(student.class_id) === selectedClassId)
    : students;

  const validateForm = (formData: FormData): Record<string, string> => {
    const errors: Record<string, string> = {};
    const studentId = String(formData.get('studentId') || '');
    const classId = String(formData.get('classId') || '');
    const incidentDate = String(formData.get('incidentDate') || '');
    const incidentType = String(formData.get('incidentType') || '');
    const description = String(formData.get('description') || '').trim();
    const actionTaken = String(formData.get('actionTaken') || '').trim();
    const file = formData.get('attachment');

    if (!classId) errors.classId = 'Select an assigned class.';
    if (!studentId) errors.studentId = 'Select an active student.';
    if (studentId && classId && !students.some((student) => student.id === studentId && String(student.class_id) === classId)) {
      errors.studentId = 'Select an active student in the chosen class.';
    }
    if (!incidentDate) {
      errors.incidentDate = 'Incident date is required.';
    } else {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(incidentDate);
      const parsed = match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : null;
      if (!match || !parsed || parsed.toISOString().slice(0, 10) !== incidentDate) {
        errors.incidentDate = 'Enter a valid incident date.';
      } else {
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        if (incidentDate > today) errors.incidentDate = 'Incident date cannot be in the future.';
      }
    }
    const incidentTypes: IncidentType[] = ['Injury', 'Illness', 'Behavioral', 'Safety Concern', 'Other'];
    if (!incidentTypes.includes(incidentType as IncidentType)) errors.incidentType = 'Select an incident type.';
    if (!description) errors.description = 'Incident description is required.';
    else if (description.length < 10) errors.description = 'Description must be at least 10 characters long.';
    else if (description.length > 4000) errors.description = 'Description cannot exceed 4000 characters.';
    if (actionTaken.length > 2000) errors.actionTaken = 'Action taken cannot exceed 2000 characters.';
    if (file instanceof File && file.name) {
      const extension = file.name.split('.').pop()?.toLowerCase();
      const allowedExtensions = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'webp'];
      if (file.size === 0) errors.attachment = 'Choose a non-empty file.';
      else if (file.size > 10 * 1024 * 1024) errors.attachment = 'Attachment must be 10 MB or smaller.';
      else if (!extension || !allowedExtensions.includes(extension)) {
        errors.attachment = 'Choose a PDF, DOC, DOCX, JPG, PNG, or WEBP file.';
      }
    }
    return errors;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || isLoadingStudents || studentsError || students.length === 0) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const errors = validateForm(formData);
    setFieldErrors(errors);
    setSubmitError(null);
    setSuccessMessage('');
    if (Object.keys(errors).length > 0) {
      setSubmitError('Please correct the highlighted fields and submit again.');
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await submitIncidentReport(formData);
      if (!result.success) {
        setFieldErrors(result.fieldErrors || {});
        setSubmitError(result.error || 'Unable to submit the incident report. Please try again.');
        return;
      }
      formRef.current?.reset();
      setFieldErrors({});
      setSuccessMessage('Incident report submitted successfully.');
    } catch {
      setSubmitError('Unable to submit the incident report. Please try again.');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const fieldClass = (field: string) => `mt-1.5 min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#374151] outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/25 ${fieldErrors[field] ? 'border-red-400 focus:border-red-500' : 'border-[#D8E4DF] focus:border-[#187055]'}`;

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-7">
      <header>
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#187055] uppercase">Student wellbeing</p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#082F27]">Report an incident</h2>
        <p className="mt-1 text-sm leading-6 text-[#6B7280]">Submit an incident involving an active student in one of your assigned classes.</p>
      </header>

      {isLoadingStudents ? (
        <div className="rounded-xl border border-[#D8E4DF] bg-[#F8FAF9] p-5 text-sm text-[#52615B]" role="status" aria-live="polite">Loading assigned students...</div>
      ) : studentsError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5" role="alert">
          <p className="text-sm text-red-800">{studentsError}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 min-h-10 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500/40">Try again</button>
        </div>
      ) : students.length === 0 ? (
        <div className="rounded-xl border border-[#D8E4DF] bg-[#F8FAF9] p-5 text-sm text-[#52615B]" role="status">No active students are available in your assigned classes.</div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} onReset={() => { setSelectedClassId(''); setFieldErrors({}); setSubmitError(null); setSuccessMessage(''); }} noValidate className="space-y-5" aria-busy={isSubmitting}>
          <div className="sr-only" role="status" aria-live="polite">{successMessage}</div>
          {submitError && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{submitError}</p>}
          {successMessage && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{successMessage}</p>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="incident-class" className="text-sm font-semibold text-[#374151]">Assigned class <span aria-hidden="true">*</span></label>
              <select id="incident-class" name="classId" defaultValue="" required aria-invalid={Boolean(fieldErrors.classId)} aria-describedby={fieldErrors.classId ? 'incident-class-error' : undefined} className={fieldClass('classId')} onChange={(event) => {
                setSelectedClassId(event.target.value);
                const studentSelect = formRef.current?.elements.namedItem('studentId');
                if (studentSelect instanceof HTMLSelectElement) studentSelect.value = '';
                setFieldErrors((current) => ({ ...current, classId: '', studentId: '' }));
              }}>
                <option value="">Select a class</option>
                {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              {fieldErrors.classId && <p id="incident-class-error" className="mt-1 text-xs text-red-700">{fieldErrors.classId}</p>}
            </div>
            <div>
              <label htmlFor="incident-student" className="text-sm font-semibold text-[#374151]">Active student <span aria-hidden="true">*</span></label>
              <select id="incident-student" name="studentId" defaultValue="" required disabled={!selectedClassId} aria-invalid={Boolean(fieldErrors.studentId)} aria-describedby={fieldErrors.studentId ? 'incident-student-error' : undefined} className={`${fieldClass('studentId')} disabled:cursor-not-allowed disabled:bg-[#F5F8F7] disabled:text-[#9CA3AF]`}>
                <option value="">Select a student</option>
                {visibleStudents.map((student) => <option key={student.id} value={student.id}>{student.full_name} — {student.class_name}</option>)}
              </select>
              {fieldErrors.studentId && <p id="incident-student-error" className="mt-1 text-xs text-red-700">{fieldErrors.studentId}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="incident-date" className="text-sm font-semibold text-[#374151]">Incident date <span aria-hidden="true">*</span></label>
              <input id="incident-date" name="incidentDate" type="date" max={new Date().toLocaleDateString('en-CA')} required aria-invalid={Boolean(fieldErrors.incidentDate)} aria-describedby={fieldErrors.incidentDate ? 'incident-date-error' : undefined} className={fieldClass('incidentDate')} />
              {fieldErrors.incidentDate && <p id="incident-date-error" className="mt-1 text-xs text-red-700">{fieldErrors.incidentDate}</p>}
            </div>
            <div>
              <label htmlFor="incident-type" className="text-sm font-semibold text-[#374151]">Incident type <span aria-hidden="true">*</span></label>
              <select id="incident-type" name="incidentType" defaultValue="" required aria-invalid={Boolean(fieldErrors.incidentType)} aria-describedby={fieldErrors.incidentType ? 'incident-type-error' : undefined} className={fieldClass('incidentType')}>
                <option value="">Select an incident type</option>
                {(['Injury', 'Illness', 'Behavioral', 'Safety Concern', 'Other'] as IncidentType[]).map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
              {fieldErrors.incidentType && <p id="incident-type-error" className="mt-1 text-xs text-red-700">{fieldErrors.incidentType}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="incident-description" className="text-sm font-semibold text-[#374151]">Incident description <span aria-hidden="true">*</span></label>
            <textarea id="incident-description" name="description" required minLength={10} maxLength={4000} rows={5} aria-invalid={Boolean(fieldErrors.description)} aria-describedby={fieldErrors.description ? 'incident-description-error' : 'incident-description-hint'} className={fieldClass('description')} />
            <p id="incident-description-hint" className="mt-1 text-xs text-[#6B7280]">Describe what happened (10–4,000 characters).</p>
            {fieldErrors.description && <p id="incident-description-error" className="mt-1 text-xs text-red-700">{fieldErrors.description}</p>}
          </div>

          <div>
            <label htmlFor="incident-action-taken" className="text-sm font-semibold text-[#374151]">Action taken</label>
            <textarea id="incident-action-taken" name="actionTaken" maxLength={2000} rows={3} aria-invalid={Boolean(fieldErrors.actionTaken)} aria-describedby={fieldErrors.actionTaken ? 'incident-action-error' : 'incident-action-hint'} className={fieldClass('actionTaken')} />
            <p id="incident-action-hint" className="mt-1 text-xs text-[#6B7280]">Optional, up to 2,000 characters.</p>
            {fieldErrors.actionTaken && <p id="incident-action-error" className="mt-1 text-xs text-red-700">{fieldErrors.actionTaken}</p>}
          </div>

          <div>
            <label htmlFor="incident-attachment" className="text-sm font-semibold text-[#374151]">Attachment <span className="font-normal text-[#6B7280]">(optional)</span></label>
            <input id="incident-attachment" name="attachment" type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp" aria-invalid={Boolean(fieldErrors.attachment)} aria-describedby={fieldErrors.attachment ? 'incident-attachment-error' : 'incident-attachment-hint'} className="mt-1.5 block min-h-11 w-full rounded-xl border border-[#D8E4DF] bg-white text-sm text-[#374151] file:mr-3 file:min-h-11 file:border-0 file:border-r file:border-[#D8E4DF] file:bg-[#F5F8F7] file:px-3 file:text-sm file:font-semibold file:text-[#145C46] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/25" />
            <p id="incident-attachment-hint" className="mt-1 text-xs text-[#6B7280]">PDF, DOC, DOCX, JPG, JPEG, PNG, or WEBP; maximum 10 MB.</p>
            {fieldErrors.attachment && <p id="incident-attachment-error" className="mt-1 text-xs text-red-700">{fieldErrors.attachment}</p>}
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-[#EEF2F0] pt-4">
            <button type="reset" disabled={isSubmitting} className="min-h-11 rounded-xl border border-[#B8D3C8] px-5 text-sm font-semibold text-[#145C46] hover:bg-[#F5F8F7] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/40 disabled:opacity-50">Clear form</button>
            <button type="submit" disabled={isSubmitting || isLoadingStudents || students.length === 0} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#187055] px-5 text-sm font-semibold text-white hover:bg-[#145C46] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/40 disabled:cursor-not-allowed disabled:opacity-60">
              {isSubmitting ? 'Submitting report...' : 'Submit incident report'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function IncidentHistoryPanel() {
  const [reports, setReports] = useState<IncidentReportItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedClass, setSelectedClass] = useState('all');
  const [reloadKey, setReloadKey] = useState(0);
  const [downloadingReports, setDownloadingReports] = useState<Set<string>>(() => new Set());
  const [downloadErrors, setDownloadErrors] = useState<Record<string, string>>({});
  const downloadingReportsRef = useRef(new Set<string>());

  useEffect(() => {
    let active = true;
    const loadReports = async () => {
      try {
        const result = await getStaffIncidentReports();
        if (!active) return;
        if (!result.success) {
          setError(result.error || 'Unable to load incident history. Please try again.');
          setReports([]);
        } else {
          setReports(result.reports);
          setError(null);
        }
      } catch {
        if (!active) return;
        setError('Unable to load incident history. Please try again.');
        setReports([]);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void loadReports();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const classOptions = useMemo(
    () => [...new Set(reports.map((report) => report.class_name || 'Class'))].sort(),
    [reports]
  );
  const filteredReports = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return reports.filter((report) => {
      const matchesStatus = selectedStatus === 'all' || report.status === selectedStatus;
      const matchesType = selectedType === 'all' || report.incident_type === selectedType;
      const matchesClass = selectedClass === 'all' || (report.class_name || 'Class') === selectedClass;
      const searchableText = [
        report.student_name,
        report.student_admission_number || '',
        report.class_name || '',
        report.incident_type,
        report.description,
        report.action_taken || '',
        report.status,
      ].join(' ').toLocaleLowerCase();
      return matchesStatus && matchesType && matchesClass && (!query || searchableText.includes(query));
    });
  }, [reports, search, selectedClass, selectedStatus, selectedType]);

  const formatIncidentDate = (value: string) => {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? 'Date unavailable'
      : new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  };

  const statusClassName = (status: IncidentReportItem['status']) => {
    if (status === 'Resolved') return 'bg-emerald-50 text-emerald-800';
    if (status === 'Under Review') return 'bg-amber-50 text-amber-800';
    return 'bg-[#E8F0EC] text-[#145C46]';
  };

  const downloadAttachment = async (report: IncidentReportItem) => {
    if (!report.attachment_name || downloadingReportsRef.current.has(report.id)) return;
    downloadingReportsRef.current.add(report.id);
    setDownloadingReports((current) => new Set(current).add(report.id));
    setDownloadErrors((current) => {
      const next = { ...current };
      delete next[report.id];
      return next;
    });

    try {
      const result = await getIncidentAttachmentDownloadUrl(report.id);
      if (!result.success || !result.signedUrl) {
        setDownloadErrors((current) => ({
          ...current,
          [report.id]: result.error || 'Unable to download this attachment. Please try again.',
        }));
        return;
      }

      const downloadUrl = new URL(result.signedUrl);
      if (downloadUrl.protocol !== 'https:' && downloadUrl.protocol !== 'http:') {
        setDownloadErrors((current) => ({
          ...current,
          [report.id]: 'The attachment download link is invalid. Please try again.',
        }));
        return;
      }

      const fileName = result.fileName || report.attachment_name;
      downloadUrl.searchParams.set('download', fileName);
      const link = document.createElement('a');
      link.href = downloadUrl.toString();
      link.download = fileName;
      link.rel = 'noopener noreferrer';
      link.referrerPolicy = 'no-referrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setDownloadErrors((current) => ({
        ...current,
        [report.id]: 'Unable to download this attachment. The link may have expired; please try again.',
      }));
    } finally {
      downloadingReportsRef.current.delete(report.id);
      setDownloadingReports((current) => {
        const next = new Set(current);
        next.delete(report.id);
        return next;
      });
    }
  };

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-7">
      <header>
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#187055] uppercase">Your submissions</p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#082F27]">Incident history</h2>
        <p className="mt-1 text-sm leading-6 text-[#6B7280]">Review incident reports submitted from your staff account.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="relative block sm:col-span-2 xl:col-span-1">
          <span className="sr-only">Search incident reports</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" aria-hidden="true" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reports..." className="min-h-11 w-full rounded-xl border border-[#D8E4DF] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#374151] outline-hidden placeholder:text-[#9CA3AF] focus:border-[#187055] focus-visible:ring-2 focus-visible:ring-[#187055]/20" />
        </label>
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-[#D8E4DF] bg-white px-3 text-xs font-medium text-[#6B7280]">
          <span>Status</span>
          <select aria-label="Filter by status" value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#374151] outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/20">
            <option value="all">All statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="Under Review">Under review</option>
            <option value="Resolved">Resolved</option>
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-[#D8E4DF] bg-white px-3 text-xs font-medium text-[#6B7280]">
          <span>Type</span>
          <select aria-label="Filter by incident type" value={selectedType} onChange={(event) => setSelectedType(event.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#374151] outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/20">
            <option value="all">All types</option>
            {(['Injury', 'Illness', 'Behavioral', 'Safety Concern', 'Other'] as IncidentType[]).map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-[#D8E4DF] bg-white px-3 text-xs font-medium text-[#6B7280]">
          <span>Class</span>
          <select aria-label="Filter by class" value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#374151] outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/20">
            <option value="all">All classes</option>
            {classOptions.map((className) => <option key={className} value={className}>{className}</option>)}
          </select>
        </label>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-[#D8E4DF] bg-[#F8FAF9] p-6 text-sm text-[#52615B]" role="status" aria-live="polite">Loading incident history...</div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5" role="alert">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-red-900">Could not load incident history</h3>
              <p className="mt-1 text-sm text-red-800">{error}</p>
              <button type="button" onClick={() => { setIsLoading(true); setError(null); setReloadKey((key) => key + 1); }} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-800 hover:bg-red-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500/40">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />Try again
              </button>
            </div>
          </div>
        </div>
      ) : reports.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-[#C7D9D0] bg-[#F8FAF9] px-5 py-10 text-center" role="status">
          <ClipboardList className="h-6 w-6 text-[#187055]" aria-hidden="true" />
          <h3 className="mt-3 text-sm font-semibold text-[#082F27]">No incident reports yet</h3>
          <p className="mt-1 text-sm text-[#6B7280]">Reports you submit will appear here.</p>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#C7D9D0] bg-[#F8FAF9] px-5 py-10 text-center" role="status">
          <h3 className="text-sm font-semibold text-[#082F27]">No matching reports</h3>
          <p className="mt-1 text-sm text-[#6B7280]">Try another search term or filter.</p>
        </div>
      ) : (
        <div className="space-y-3" aria-label="Incident reports">
          <p className="text-xs font-medium text-[#6B7280]" aria-live="polite">Showing {filteredReports.length} of {reports.length} reports</p>
          {filteredReports.map((report) => (
            <article key={report.id} className="rounded-2xl border border-[#D8E4DF] bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-base font-semibold leading-6 text-[#082F27]">{report.student_name}</h3>
                  <p className="mt-1 text-sm text-[#52615B]">{report.class_name || 'Class unavailable'}{report.student_admission_number ? ` · Admission ${report.student_admission_number}` : ''}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClassName(report.status)}`}>{report.status}</span>
              </div>
              <div className="mt-4 grid gap-2 border-y border-[#EEF2F0] py-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <p><span className="font-semibold text-[#374151]">Incident date: </span><span className="text-[#52615B]">{formatIncidentDate(report.incident_date)}</span></p>
                <p><span className="font-semibold text-[#374151]">Type: </span><span className="text-[#52615B]">{report.incident_type}</span></p>
                <p><span className="font-semibold text-[#374151]">Submitted: </span><span className="text-[#52615B]">{formatPublishedDate(report.created_at)}</span></p>
              </div>
              <div className="mt-3">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Incident details</h4>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#52615B]">{report.description}</p>
              </div>
              {report.action_taken && (
                <div className="mt-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Action taken</h4>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#52615B]">{report.action_taken}</p>
                </div>
              )}
              {report.admin_notes && (
                <div className="mt-3 rounded-xl bg-[#F5F8F7] p-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[#52615B]">Administration notes</h4>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#52615B]">{report.admin_notes}</p>
                </div>
              )}
              {report.attachment_name && (
                <div className="mt-4 border-t border-[#EEF2F0] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="min-w-0 break-all text-xs text-[#6B7280]">Attachment: {report.attachment_name}</p>
                    <button
                      type="button"
                      onClick={() => void downloadAttachment(report)}
                      disabled={downloadingReports.has(report.id)}
                      aria-label={downloadingReports.has(report.id)
                        ? `Downloading attachment for ${report.student_name}`
                        : `Download attachment ${report.attachment_name}`}
                      aria-describedby={downloadErrors[report.id] ? `incident-download-error-${report.id}` : undefined}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#B8D3C8] bg-white px-3 py-2 text-xs font-semibold text-[#145C46] hover:bg-[#F5F8F7] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/40 disabled:cursor-wait disabled:opacity-60"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {downloadingReports.has(report.id) ? 'Preparing download...' : 'Download attachment'}
                    </button>
                  </div>
                  {downloadingReports.has(report.id) && (
                    <p className="sr-only" role="status" aria-live="polite">Preparing download for {report.attachment_name}.</p>
                  )}
                  {downloadErrors[report.id] && (
                    <p id={`incident-download-error-${report.id}`} className="mt-2 text-xs text-red-700" role="alert" aria-live="assertive">
                      {downloadErrors[report.id]}
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

const tabPanels: Record<CommunicationTab, () => React.ReactNode> = {
  announcements: AnnouncementsPanel,
  notices: NoticesPanel,
  notifications: NotificationsPanel,
  'report-incident': ReportIncidentPanel,
  'incident-history': IncidentHistoryPanel,
};

export default function StaffCommunicationPage() {
  const [activeTab, setActiveTab] = useState<CommunicationTab>('announcements');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (new URLSearchParams(window.location.search).get('tab') === 'notifications') {
        setActiveTab('notifications');
      }
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, []);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = tabs[nextIndex];
      setActiveTab(nextTab.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      <header>
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium tracking-widest text-[#187055] uppercase">
            Staff Portal
          </span>
          <span className="text-[#D8E4DF]" aria-hidden="true">•</span>
          <span className="text-[12px] font-medium text-[#6B7280]">Communication</span>
        </div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#082F27]">
          Communication
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-[#6B7280]">
          Stay informed, review staff notices, and manage student incident reporting from one place.
        </p>
      </header>

      <section aria-label="Staff communication sections" className="space-y-4">
        <div className="rounded-2xl border border-[#D8E4DF] bg-white p-2 shadow-xs">
          <div
            role="tablist"
            aria-label="Communication sections"
            className="flex gap-1 overflow-x-auto [scrollbar-width:thin]"
          >
            {tabs.map((tab, index) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  ref={(element) => {
                    tabRefs.current[index] = element;
                  }}
                  id={`communication-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`communication-panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/40 sm:px-4 sm:text-[13px] ${
                    isSelected
                      ? 'bg-[#187055] text-white shadow-xs'
                      : 'text-[#52615B] hover:bg-[#F5F8F7] hover:text-[#082F27]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {tabs.map((tab) => {
          const Panel = tabPanels[tab.id];

          return (
            <section
              key={tab.id}
              id={`communication-panel-${tab.id}`}
              role="tabpanel"
              aria-labelledby={`communication-tab-${tab.id}`}
              tabIndex={0}
              hidden={activeTab !== tab.id}
              className="overflow-hidden rounded-2xl border border-[#D8E4DF] bg-white shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/30"
            >
              <Panel />
            </section>
          );
        })}
      </section>
    </div>
  );
}