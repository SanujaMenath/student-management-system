'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  getAuthenticatedStaffContext as getStaffContext,
  requireAdminContext,
} from '@/lib/auth/guards';
import {
  escapePostgrestFilterPattern,
  isValidUuid,
} from '@/lib/supabase/filter-utils';
import {
  MAX_INCIDENT_ATTACHMENT_SIZE,
  resolveIncidentAttachmentMimeType,
  uploadIncidentAttachmentFile,
  deleteIncidentAttachmentFile,
  getIncidentAttachmentSignedUrl,
} from '@/lib/incident-attachments-storage';
import type {
  IncidentType,
  IncidentStatus,
  IncidentReportItem,
  IncidentActionResult,
  AssignedStudentOption,
  StaffAnnouncementItem,
  StaffNoticeItem,
  StaffNotificationItem,
  GetStaffAnnouncementsResponse,
  GetStaffNoticesResponse,
  GetStaffNotificationsResponse,
  GetAssignedStudentsResponse,
  GetStaffIncidentReportsResponse,
  SignedUrlResult,
} from '@/types/communication';

const VALID_INCIDENT_TYPES: readonly IncidentType[] = [
  'Injury',
  'Illness',
  'Behavioral',
  'Safety Concern',
  'Other',
];

interface RawJoinedStudent {
  id: string;
  first_name: string;
  last_name: string;
  admission_number?: string;
}

interface RawJoinedClass {
  id: number;
  name: string;
}

interface RawIncidentReportRow {
  id: string;
  student_id: string;
  class_id: number;
  reporter_profile_id: string;
  staff_id: string;
  incident_date: string;
  incident_type: IncidentType;
  description: string;
  action_taken: string | null;
  status: 'Submitted' | 'Under Review' | 'Resolved';
  admin_notes: string | null;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_size: number | null;
  attachment_mime_type: string | null;
  created_at: string;
  updated_at: string;
  students?: RawJoinedStudent | RawJoinedStudent[] | null;
  classes?: RawJoinedClass | RawJoinedClass[] | null;
  staff?: { full_name?: string } | { full_name?: string }[] | null;
}

/**
 * Validates that an incident date string:
 * 1. Strictly conforms to the 'YYYY-MM-DD' format.
 * 2. Represents a valid, real calendar date (rejecting impossible dates like 2026-02-30).
 * 3. Does not represent a future date.
 */
function validateIncidentDate(dateStr: string): { valid: boolean; error?: string } {
  if (!dateStr) {
    return { valid: false, error: 'Incident date is required.' };
  }

  // 1. Strict YYYY-MM-DD format check
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return { valid: false, error: 'Incident date must be in YYYY-MM-DD format.' };
  }

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10); // 1 - 12
  const day = parseInt(match[3], 10);   // 1 - 31

  if (month < 1 || month > 12) {
    return { valid: false, error: 'Invalid incident date format.' };
  }

  // 2. Reject impossible calendar dates (e.g. 2026-02-30, leap years, 30-day months)
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return { valid: false, error: 'Invalid calendar date.' };
  }

  // 3. Reject future incident dates
  const now = new Date();
  const todayEndUtc = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
  );
  if (utcDate > todayEndUtc) {
    return { valid: false, error: 'Incident date cannot be in the future.' };
  }

  return { valid: true };
}

async function hasExpectedIncidentAttachmentContent(
  file: File,
  canonicalMime: string
): Promise<boolean> {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const startsWith = (...signature: number[]) =>
      signature.every((byte, index) => bytes[index] === byte);

    switch (canonicalMime) {
      case 'application/pdf':
        return new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-';
      case 'image/jpeg':
        return startsWith(0xff, 0xd8, 0xff);
      case 'image/png':
        return startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
      case 'image/webp':
        return (
          bytes.length >= 12 &&
          new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF' &&
          new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP'
        );
      case 'application/msword':
        return startsWith(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1);
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
        if (!startsWith(0x50, 0x4b, 0x03, 0x04)) return false;
        const zipDirectory = new TextDecoder().decode(bytes);
        return zipDirectory.includes('[Content_Types].xml') && zipDirectory.includes('word/');
      }
      default:
        return false;
    }
  } catch (error) {
    console.error('Incident attachment content validation failed:', error);
    return false;
  }
}

function isNotificationsTableUnavailable(error: { code?: string; message?: string }): boolean {
  const message = (error.message || '').toLowerCase();
  return (
    error.code === '42P01' ||
    (message.includes('notifications') &&
      (message.includes('does not exist') || message.includes('could not find the table')))
  );
}

async function insertNotificationsBestEffort(
  supabase: Awaited<ReturnType<typeof createClient>>,
  recipientIds: string[],
  notification: {
    title: string;
    message: string;
    type: 'announcement' | 'incident';
    link?: string;
  }
): Promise<void> {
  const title = notification.title.trim();
  const message = notification.message.trim();
  if (!title || title.length > 200 || !message || message.length > 1000) {
    console.error('Skipped invalid notification content.');
    return;
  }

  const uniqueRecipientIds = [...new Set(recipientIds.filter(isValidUuid))];
  if (uniqueRecipientIds.length === 0) return;

  try {
    const { error } = await supabase.from('notifications').insert(
      uniqueRecipientIds.map((userId) => ({
        user_id: userId,
        title,
        message,
        type: notification.type,
        link: notification.link,
        is_read: false,
      }))
    );
    if (error) console.error('Best-effort notification insert failed:', error);
  } catch (error) {
    console.error('Unexpected best-effort notification insert failure:', error);
  }
}

async function resolveActiveStaffNotificationRecipients(
  supabase: Awaited<ReturnType<typeof createClient>>,
  targetClass: string
): Promise<string[]> {
  if (targetClass === 'Parents') return [];

  let staffIds: string[] = [];

  if (targetClass === 'All Classes' || targetClass === 'Staff') {
    const { data, error } = await supabase
      .from('staff')
      .select('profile_id')
      .eq('status', 'Active')
      .not('profile_id', 'is', null);
    if (error) {
      console.error('Failed to resolve active staff announcement recipients:', error);
      return [];
    }
    staffIds = (data || []).flatMap((row) => row.profile_id ? [row.profile_id] : []);
  } else {
    const { data: classRows, error: classError } = await supabase
      .from('classes')
      .select('teacher_id')
      .eq('name', targetClass);
    if (classError) {
      console.error('Failed to resolve announcement class recipients:', classError);
      return [];
    }

    const teacherIds = [...new Set((classRows || []).flatMap((row) => row.teacher_id ? [row.teacher_id] : []))];
    if (teacherIds.length === 0) return [];

    const { data, error } = await supabase
      .from('staff')
      .select('profile_id')
      .in('id', teacherIds)
      .eq('status', 'Active')
      .not('profile_id', 'is', null);
    if (error) {
      console.error('Failed to resolve active class staff recipients:', error);
      return [];
    }
    staffIds = (data || []).flatMap((row) => row.profile_id ? [row.profile_id] : []);
  }

  const validProfileIds = [...new Set(staffIds.filter(isValidUuid))];
  if (validProfileIds.length === 0) return [];

  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .in('id', validProfileIds)
    .eq('role', 'staff');
  if (profileError) {
    console.error('Failed to verify staff announcement recipients:', profileError);
    return [];
  }

  return [...new Set((profiles || []).map((profile) => profile.id).filter(isValidUuid))];
}

async function notifyStaffAboutAnnouncementBestEffort(
  supabase: Awaited<ReturnType<typeof createClient>>,
  announcement: Pick<StaffAnnouncementItem, 'title' | 'target_class'>,
  updated = false
): Promise<void> {
  try {
    const recipientIds = await resolveActiveStaffNotificationRecipients(
      supabase,
      announcement.target_class || 'All Classes'
    );
    await insertNotificationsBestEffort(supabase, recipientIds, {
      title: updated ? 'Announcement updated' : 'New announcement',
      message: `${updated ? 'Updated' : 'New'} announcement: ${announcement.title}`,
      type: 'announcement',
      link: '/staff/communication',
    });
  } catch (error) {
    console.error('Best-effort announcement notification workflow failed:', error);
  }
}

/**
 * Resolves the authenticated staff context and their assigned classes.
 *
 * Identity and Assignment Resolution Chain:
 * 1. Authenticated User (auth.users.id) via Supabase Auth session
 * 2. User Profile (public.profiles.id) verifying role = 'staff'
 * 3. Staff Entity (public.staff.id) via staff.profile_id = user.id (status = 'Active')
 * 4. Assigned Classes (public.classes) via classes.teacher_id = staff.id
 */
async function getAuthenticatedStaffContext() {
  return getStaffContext('perform communication operations');
}

function safeStaffContextError(
  error: string,
  status: number,
  operation: string
): string {
  if (status >= 500) {
    console.error(`Staff communication authorization/context failure while attempting to ${operation}:`, error);
    return `Unable to ${operation} right now. Please try again.`;
  }
  return error;
}

/**
 * 1. Fetch Staff Announcements (Tab 1: Announcements)
 * Scoped to announcements for 'All Classes', 'Staff', or the teacher's assigned classes.
 */
export async function getStaffAnnouncements(filter?: {
  category?: string;
  search?: string;
}): Promise<GetStaffAnnouncementsResponse> {
  const context = await getAuthenticatedStaffContext();
  if ('error' in context) {
    return {
      success: false,
      announcements: [],
      error: safeStaffContextError(context.error, context.status, 'load announcements'),
    };
  }

  const { supabase, classes } = context;
  const assignedClassNames = classes.map((c) => c.name);

  try {
    let query = supabase
      .from('announcements')
      .select('id, title, category, content, target_class, published_by, published_at, is_important')
      .order('is_important', { ascending: false })
      .order('published_at', { ascending: false });

    if (filter?.category && filter.category !== 'all') {
      query = query.eq('category', filter.category);
    }

    if (filter?.search?.trim()) {
      const pattern = escapePostgrestFilterPattern(filter.search.trim());
      query = query.or(`title.ilike.${pattern},content.ilike.${pattern}`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Failed to load staff announcements:', error);
      return {
        success: false,
        announcements: [],
        error: 'Unable to load announcements right now. Please try again.',
      };
    }

    // Audience filter: Staff members see announcements targeted to All Classes, Staff, or their assigned classes
    // Normalized using trim() and case-insensitive matching
    const staffAnnouncements: StaffAnnouncementItem[] = (data || []).filter((item) => {
      const normalizedTarget = (item.target_class || '').trim().toLowerCase();
      if (!normalizedTarget || normalizedTarget === 'all classes' || normalizedTarget === 'staff') {
        return true;
      }
      return assignedClassNames.some(
        (className) => className.trim().toLowerCase() === normalizedTarget
      );
    });

    return {
      success: true,
      announcements: staffAnnouncements,
    };
  } catch (err) {
    console.error('Unexpected error while loading staff announcements:', err);
    return {
      success: false,
      announcements: [],
      error: 'Unable to load announcements right now. Please try again.',
    };
  }
}

/**
 * 2. Fetch Staff Notices (Tab 2: Notices)
 * Official administrative circulars, guidelines, term dates, and policy notices.
 */
export async function getStaffNotices(filter?: {
  category?: string;
  search?: string;
}): Promise<GetStaffNoticesResponse> {
  const context = await getAuthenticatedStaffContext();
  if ('error' in context) {
    return {
      success: false,
      notices: [],
      error: safeStaffContextError(context.error, context.status, 'load notices'),
    };
  }

  const { supabase, classes } = context;
  const assignedClassNames = classes.map((c) => c.name);

  try {
    let query = supabase
      .from('announcements')
      .select('id, title, category, content, target_class, published_by, published_at, is_important')
      .order('is_important', { ascending: false })
      .order('published_at', { ascending: false });

    // Category filter: applied if explicitly provided by caller
    if (filter?.category && filter.category !== 'all') {
      query = query.eq('category', filter.category);
    }

    // Search filter across title and content (safely quoted and escaped)
    if (filter?.search?.trim()) {
      const pattern = escapePostgrestFilterPattern(filter.search.trim());
      query = query.or(`title.ilike.${pattern},content.ilike.${pattern}`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Failed to load staff notices:', error);
      return {
        success: false,
        notices: [],
        error: 'Unable to load notices right now. Please try again.',
      };
    }

    // Audience filter: normalized using trim() and case-insensitive matching
    const staffNotices: StaffNoticeItem[] = (data || []).filter((item) => {
      const normalizedTarget = (item.target_class || '').trim().toLowerCase();
      if (!normalizedTarget || normalizedTarget === 'all classes' || normalizedTarget === 'staff') {
        return true;
      }
      return assignedClassNames.some(
        (className) => className.trim().toLowerCase() === normalizedTarget
      );
    });

    return {
      success: true,
      notices: staffNotices,
    };
  } catch (err) {
    console.error('Unexpected error while loading staff notices:', err);
    return {
      success: false,
      notices: [],
      error: 'Unable to load notices right now. Please try again.',
    };
  }
}

/**
 * 3. Fetch Staff Personal / System Notifications (Tab 3: Notifications)
 * Includes graceful fallback if public.notifications has not yet been applied.
 */
export async function getStaffNotifications(): Promise<GetStaffNotificationsResponse> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      notifications: [],
      unreadCount: 0,
      error: 'Authentication required. Please log in to view notifications.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, user_id, title, message, type, is_read, link, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      // Graceful fallback for unapplied migration (Postgres 42P01: relation does not exist)
      if (isNotificationsTableUnavailable(error)) {
        return {
          success: false,
          notifications: [],
          unreadCount: 0,
          unavailable: true,
          error: 'Notifications are currently unavailable. Please try again later.',
        };
      }
      console.error('Failed to load staff notifications:', error);
      return {
        success: false,
        notifications: [],
        unreadCount: 0,
        error: 'Unable to load notifications right now. Please try again.',
      };
    }

    const notifications: StaffNotificationItem[] = (data || []).map((item) => ({
      id: item.id,
      user_id: item.user_id,
      title: item.title,
      message: item.message,
      type: item.type,
      is_read: item.is_read,
      link: item.link,
      created_at: item.created_at,
    }));

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return {
      success: true,
      notifications,
      unreadCount,
    };
  } catch (err) {
    console.error('Unexpected error while loading staff notifications:', err);
    return {
      success: false,
      notifications: [],
      unreadCount: 0,
      error: 'Unable to load notifications right now. Please try again.',
    };
  }
}

/** Returns the unread notification count for the authenticated user. */
export async function getStaffUnreadNotificationCount(): Promise<{
  success: boolean;
  unreadCount: number;
  unavailable?: boolean;
}> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return { success: false, unreadCount: 0 };

  try {
    const { count, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    if (error) {
      if (isNotificationsTableUnavailable(error)) {
        return { success: false, unreadCount: 0, unavailable: true };
      }
      console.error('Failed to count staff notifications:', error);
      return { success: false, unreadCount: 0 };
    }

    return { success: true, unreadCount: count ?? 0 };
  } catch (err) {
    console.error('Unexpected error while counting staff notifications:', err);
    return { success: false, unreadCount: 0 };
  }
}

/**
 * 4. Mark a specific notification as read
 */
export async function markNotificationAsRead(
  notificationId: string
): Promise<{ success: boolean; error?: string | null }> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Authentication required.' };
  }

  if (typeof notificationId !== 'string' || !isValidUuid(notificationId)) {
    return { success: false, error: 'Invalid notification ID.' };
  }
  const normalizedNotificationId = notificationId.trim();

  try {
    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', normalizedNotificationId)
      .eq('user_id', user.id)
      .select('id')
      .maybeSingle();

    if (error) {
      if (isNotificationsTableUnavailable(error)) {
        return { success: false, error: 'Notifications are currently unavailable. Please try again later.' };
      }
      console.error('Failed to mark staff notification as read:', error);
      return { success: false, error: 'Unable to update the notification right now. Please try again.' };
    }

    if (!data) {
      return { success: false, error: 'Notification was not found or is no longer available.' };
    }

    revalidatePath('/staff/communication');
    revalidatePath('/staff');
    return { success: true };
  } catch (err) {
    console.error('Unexpected error while marking staff notification as read:', err);
    return {
      success: false,
      error: 'Unable to update the notification right now. Please try again.',
    };
  }
}

/**
 * 5. Mark all user notifications as read
 */
export async function markAllNotificationsAsRead(): Promise<{
  success: boolean;
  error?: string | null;
}> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Authentication required.' };
  }

  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    if (error) {
      if (isNotificationsTableUnavailable(error)) {
        return { success: false, error: 'Notifications are currently unavailable. Please try again later.' };
      }
      console.error('Failed to mark all staff notifications as read:', error);
      return { success: false, error: 'Unable to update notifications right now. Please try again.' };
    }

    revalidatePath('/staff/communication');
    return { success: true };
  } catch (err) {
    console.error('Unexpected error while marking all staff notifications as read:', err);
    return {
      success: false,
      error: 'Unable to update notifications right now. Please try again.',
    };
  }
}

/**
 * 6. Get Students Enrolled in the Staff Member's Assigned Classes
 * For populating the student selection dropdown in the Incident Reporting form.
 */
export async function getStaffAssignedStudentsForIncidents(): Promise<GetAssignedStudentsResponse> {
  const context = await getAuthenticatedStaffContext();
  if ('error' in context) {
    return {
      success: false,
      students: [],
      error: safeStaffContextError(context.error, context.status, 'load assigned students'),
    };
  }

  const { supabase, classes } = context;
  if (!classes || classes.length === 0) {
    return {
      success: true,
      students: [],
    };
  }

  const classIds = classes.map((c) => c.id);
  const classMap = new Map(classes.map((c) => [c.id, c.name]));

  try {
    const { data: students, error: studentsError } = await supabase
      .from('students')
      .select('id, admission_number, first_name, last_name, class_id')
      .in('class_id', classIds)
      .eq('status', 'Active')
      .order('first_name', { ascending: true });

    if (studentsError) {
      console.error('Failed to load students for staff incident reporting:', studentsError);
      return {
        success: false,
        students: [],
        error: 'Unable to load assigned students right now. Please try again.',
      };
    }

    const studentOptions: AssignedStudentOption[] = (students || []).map((s) => ({
      id: s.id,
      admission_number: s.admission_number,
      first_name: s.first_name,
      last_name: s.last_name,
      full_name: `${s.first_name} ${s.last_name}`,
      class_id: s.class_id,
      class_name: classMap.get(s.class_id) || 'Assigned Class',
    }));

    return {
      success: true,
      students: studentOptions,
    };
  } catch (err) {
    console.error('Unexpected error while loading students for staff incident reporting:', err);
    return {
      success: false,
      students: [],
      error: 'Unable to load assigned students right now. Please try again.',
    };
  }
}

/**
 * 7. Submit Incident Report
 * Server action validating inputs, verifying teacher assignment, uploading attachment with rollback guard,
 * and recording the incident report.
 */
export async function submitIncidentReport(
  formData: FormData
): Promise<IncidentActionResult> {
  const context = await getAuthenticatedStaffContext();
  if ('error' in context) {
    return {
      success: false,
      error: safeStaffContextError(context.error, context.status, 'submit the incident report'),
    };
  }

  const { supabase, user, staff, classes } = context;
  const fieldErrors: Record<string, string> = {};

  const readTextField = (name: string, required: boolean): string => {
    const value = formData.get(name);
    if (value === null && !required) return '';
    if (typeof value !== 'string') {
      fieldErrors[name] = required ? 'This field is required.' : 'Invalid field value.';
      return '';
    }
    return value.trim();
  };

  const studentId = readTextField('studentId', true);
  const classIdRaw = readTextField('classId', true);
  const incidentDate = readTextField('incidentDate', true);
  const incidentTypeRaw = readTextField('incidentType', true);
  const description = readTextField('description', true);
  const actionTaken = readTextField('actionTaken', false);

  const attachmentValue = formData.get('attachment');
  let attachment: File | null = null;
  if (typeof File !== 'undefined' && attachmentValue instanceof File) {
    if (attachmentValue.size === 0 && attachmentValue.name === '') {
      attachment = null;
    } else {
      attachment = attachmentValue;
    }
  } else if (attachmentValue !== null) {
    fieldErrors.attachment = 'Invalid attachment value. Please select a supported file.';
  }

  // 1. Student ID validation
  const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
  if (!studentId) {
    fieldErrors.studentId = 'Please select a student.';
  } else if (!uuidRegex.test(studentId)) {
    fieldErrors.studentId = 'Invalid student ID format.';
  }

  // 2. Class ID validation (Strict positive integer: rejects '1abc', '1.5', empty, negative numbers)
  const positiveIntRegex = /^[1-9]\d*$/;
  if (!classIdRaw || !positiveIntRegex.test(classIdRaw)) {
    fieldErrors.classId = 'Please select a valid class.';
  }
  const classId = positiveIntRegex.test(classIdRaw) ? Number(classIdRaw) : 0;

  // 3. Incident Date validation (Strict YYYY-MM-DD, impossible calendar date rejection, no future dates)
  const dateValidation = validateIncidentDate(incidentDate);
  if (!dateValidation.valid && dateValidation.error) {
    fieldErrors.incidentDate = dateValidation.error;
  }

  // 4. Incident Type validation
  if (!incidentTypeRaw) {
    fieldErrors.incidentType = 'Please select an incident type.';
  } else if (!VALID_INCIDENT_TYPES.includes(incidentTypeRaw as IncidentType)) {
    fieldErrors.incidentType = `Incident type must be one of: ${VALID_INCIDENT_TYPES.join(', ')}.`;
  }

  // 5. Description validation
  if (!description) {
    fieldErrors.description = 'Incident description is required.';
  } else if (description.length < 10) {
    fieldErrors.description = 'Description must be at least 10 characters long.';
  } else if (description.length > 4000) {
    fieldErrors.description = 'Description cannot exceed 4000 characters.';
  }

  // 6. Action Taken validation
  if (actionTaken && actionTaken.length > 2000) {
    fieldErrors.actionTaken = 'Action taken cannot exceed 2000 characters.';
  }

  // 7. Optional Attachment Validation
  let canonicalMime: string | null = null;
  if (attachment !== null) {
    if (attachment.size <= 0 || !attachment.name) {
      fieldErrors.attachment = 'The selected attachment is empty. Please choose a valid file.';
    } else if (attachment.size > MAX_INCIDENT_ATTACHMENT_SIZE) {
      fieldErrors.attachment = 'Attachment file size exceeds the 10 MB limit.';
    } else {
      const mimeResult = resolveIncidentAttachmentMimeType(attachment.name, attachment.type);
      if (!mimeResult.valid || !mimeResult.canonicalMime) {
        fieldErrors.attachment = mimeResult.error || 'Unsupported attachment file format.';
      } else {
        const contentMatches = await hasExpectedIncidentAttachmentContent(
          attachment,
          mimeResult.canonicalMime
        );
        if (!contentMatches) {
          fieldErrors.attachment = 'The file contents do not match a supported attachment format.';
        } else {
          canonicalMime = mimeResult.canonicalMime;
        }
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      error: 'Please correct the highlighted errors before submitting.',
      fieldErrors,
    };
  }

  // Authorization Check: Confirm class is assigned to this teacher
  const isAssignedClass = classes.some((c) => c.id === classId);
  if (!isAssignedClass) {
    return {
      success: false,
      error: 'Unauthorized: You are not assigned to teach this class.',
    };
  }

  // Student verification: Confirm student belongs to this class and is Active
  let studentRecord: {
    first_name: string;
    last_name: string;
    admission_number: string;
    status: string;
  } | null = null;
  try {
    const { data, error: studentError } = await supabase
      .from('students')
      .select('id, first_name, last_name, admission_number, class_id, status')
      .eq('id', studentId)
      .eq('class_id', classId)
      .maybeSingle();

    if (studentError) {
      console.error('Failed to verify incident report student:', studentError);
      return {
        success: false,
        error: 'The selected student could not be verified for this class. Please try again.',
      };
    }
    if (data) {
      studentRecord = {
        first_name: data.first_name,
        last_name: data.last_name,
        admission_number: data.admission_number,
        status: data.status,
      };
    }
  } catch (studentVerificationError) {
    console.error('Unexpected error while verifying incident report student:', studentVerificationError);
    return {
      success: false,
      error: 'The selected student could not be verified for this class. Please try again.',
    };
  }

  if (!studentRecord) {
    return {
      success: false,
      error: 'The selected student could not be verified for this class. Please try again.',
    };
  }

  if (studentRecord.status !== 'Active') {
    return {
      success: false,
      error: `Cannot report incident for student with status "${studentRecord.status}". Only active students can be selected.`,
    };
  }

  // Step A: Storage Upload (if attachment provided)
  let uploadedStoragePath: string | null = null;
  let attachmentFileName: string | null = null;
  let attachmentFileSize: number | null = null;

  if (attachment !== null && canonicalMime) {
    let uploadResult;
    try {
      uploadResult = await uploadIncidentAttachmentFile({
        supabase,
        reporterProfileId: user.id,
        file: attachment,
        fileName: attachment.name,
        contentType: canonicalMime,
      });
    } catch (uploadError) {
      console.error('Unexpected error while uploading incident attachment:', uploadError);
      return {
        success: false,
        error: 'Unable to upload the attachment. Please try again or choose another file.',
      };
    }

    if (!uploadResult.success || !uploadResult.storagePath) {
      console.error('Failed to upload incident attachment:', uploadResult.error);
      return {
        success: false,
        error: 'Unable to upload the attachment. Please try again or choose another file.',
      };
    }

    uploadedStoragePath = uploadResult.storagePath;
    attachmentFileName = attachment.name;
    attachmentFileSize = attachment.size;
  }

  // Step B: Database Insert with Atomic Rollback Guard
  try {
    const insertPayload = {
      student_id: studentId,
      class_id: classId,
      reporter_profile_id: user.id,
      staff_id: staff.id,
      incident_date: incidentDate,
      incident_type: incidentTypeRaw as IncidentType,
      description,
      action_taken: actionTaken || null,
      status: 'Submitted',
      attachment_path: uploadedStoragePath,
      attachment_name: attachmentFileName,
      attachment_size: attachmentFileSize,
      attachment_mime_type: canonicalMime,
    };

    const { data: insertedReport, error: insertError } = await supabase
      .from('incident_reports')
      .insert(insertPayload)
      .select('*, students(first_name, last_name, admission_number), classes(name)')
      .single();

    if (insertError) {
      console.error('Failed to save incident report:', insertError);
      // Atomic rollback: Delete uploaded storage file if database insert failed
      if (uploadedStoragePath) {
        try {
          const rollback = await deleteIncidentAttachmentFile(supabase, uploadedStoragePath);
          if (!rollback.success) {
            console.error('Failed to clean up incident attachment after report insert failure:', rollback.error);
          }
        } catch (rollbackError) {
          console.error('Unexpected incident attachment cleanup failure after report insert failure:', rollbackError);
        }
      }

      if (insertError.code === '42P01') {
        return {
          success: false,
          error: 'The incident reporting database table is pending migration. Please apply migration 012_staff_communication.sql.',
        };
      }

      return {
        success: false,
        error: 'Unable to submit the incident report right now. Please try again.',
      };
    }

    // Step C: Automated confirmation notification for reporting teacher (best-effort)
    try {
      const { error: notificationError } = await supabase.from('notifications').insert({
        user_id: user.id,
        title: 'Incident Report Submitted',
        message: `Your incident report for ${studentRecord.first_name} ${studentRecord.last_name} (${incidentTypeRaw}) has been submitted to administration.`,
        type: 'incident',
        is_read: false,
      });

      if (notificationError) {
        console.error(
          'Best-effort incident notification insert failed:',
          notificationError.message
        );
      }
    } catch (notificationErr) {
      console.error(
        'Best-effort incident notification exception:',
        notificationErr instanceof Error ? notificationErr.message : 'Unknown error'
      );
    }

    revalidatePath('/staff/communication');
    revalidatePath('/admin/communication');

    const rawReport = insertedReport as RawIncidentReportRow;
    const student = Array.isArray(rawReport.students) ? rawReport.students[0] : rawReport.students;
    const assignedClass = Array.isArray(rawReport.classes) ? rawReport.classes[0] : rawReport.classes;

    const formattedReport: IncidentReportItem = {
      id: rawReport.id,
      student_id: rawReport.student_id,
      student_name: student ? `${student.first_name} ${student.last_name}` : `${studentRecord.first_name} ${studentRecord.last_name}`,
      student_admission_number: student?.admission_number || studentRecord.admission_number,
      class_id: rawReport.class_id,
      class_name: assignedClass?.name || 'Class',
      reporter_profile_id: rawReport.reporter_profile_id,
      staff_id: rawReport.staff_id,
      staff_name: staff.full_name,
      incident_date: rawReport.incident_date,
      incident_type: rawReport.incident_type,
      description: rawReport.description,
      action_taken: rawReport.action_taken,
      status: rawReport.status,
      admin_notes: rawReport.admin_notes,
      attachment_path: rawReport.attachment_path,
      attachment_name: rawReport.attachment_name,
      attachment_size: rawReport.attachment_size,
      attachment_mime_type: rawReport.attachment_mime_type,
      created_at: rawReport.created_at,
      updated_at: rawReport.updated_at,
    };

    return {
      success: true,
      data: formattedReport,
    };
  } catch (err) {
    console.error('Unexpected error while saving incident report:', err);
    if (uploadedStoragePath) {
      try {
        const rollback = await deleteIncidentAttachmentFile(supabase, uploadedStoragePath);
        if (!rollback.success) {
          console.error('Failed to clean up incident attachment after unexpected report failure:', rollback.error);
        }
      } catch (rollbackError) {
        console.error('Unexpected incident attachment cleanup failure after report error:', rollbackError);
      }
    }
    return {
      success: false,
      error: 'Unable to submit the incident report right now. Please try again.',
    };
  }
}

/**
 * 8. Fetch Staff Incident Reports
 * Retrieves all incident reports submitted by this staff member.
 */
export async function getStaffIncidentReports(): Promise<GetStaffIncidentReportsResponse> {
  const context = await getAuthenticatedStaffContext();
  if ('error' in context) {
    return {
      success: false,
      reports: [],
      error: safeStaffContextError(context.error, context.status, 'load incident history'),
    };
  }

  const { supabase, user, staff } = context;

  try {
    const { data, error } = await supabase
      .from('incident_reports')
      .select(`
        id,
        student_id,
        class_id,
        reporter_profile_id,
        staff_id,
        incident_date,
        incident_type,
        description,
        action_taken,
        status,
        admin_notes,
        attachment_path,
        attachment_name,
        attachment_size,
        attachment_mime_type,
        created_at,
        updated_at,
        students ( id, first_name, last_name, admission_number ),
        classes ( id, name )
      `)
      .eq('reporter_profile_id', user.id)
      .order('incident_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === '42P01' || error.message?.includes('relation "public.incident_reports" does not exist')) {
        return {
          success: true,
          reports: [],
        };
      }
      console.error('Failed to load staff incident reports:', error);
      return {
        success: false,
        reports: [],
        error: 'Unable to load incident history right now. Please try again.',
      };
    }

    const reports: IncidentReportItem[] = ((data as unknown as RawIncidentReportRow[]) || []).map((row) => {
      const student = Array.isArray(row.students) ? row.students[0] : row.students;
      const assignedClass = Array.isArray(row.classes) ? row.classes[0] : row.classes;

      return {
        id: row.id,
        student_id: row.student_id,
        student_name: student ? `${student.first_name} ${student.last_name}` : 'Unknown Student',
        student_admission_number: student?.admission_number,
        class_id: row.class_id,
        class_name: assignedClass?.name || 'Class',
        reporter_profile_id: row.reporter_profile_id,
        staff_id: row.staff_id,
        staff_name: staff.full_name,
        incident_date: row.incident_date,
        incident_type: row.incident_type,
        description: row.description,
        action_taken: row.action_taken,
        status: row.status,
        admin_notes: row.admin_notes,
        attachment_path: row.attachment_path,
        attachment_name: row.attachment_name,
        attachment_size: row.attachment_size,
        attachment_mime_type: row.attachment_mime_type,
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
    });

    return {
      success: true,
      reports,
    };
  } catch (err) {
    console.error('Unexpected error while loading staff incident reports:', err);
    return {
      success: false,
      reports: [],
      error: 'Unable to load incident history right now. Please try again.',
    };
  }
}

/**
 * 9. Secure Download Workflow for Incident Attachment
 * Generates a temporary signed URL with authorization verification.
 */
export async function getIncidentAttachmentDownloadUrl(
  reportId: string
): Promise<SignedUrlResult> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      signedUrl: null,
      error: 'Authentication required to download attachments.',
    };
  }

  if (typeof reportId !== 'string' || !isValidUuid(reportId)) {
    return {
      success: false,
      signedUrl: null,
      error: 'Invalid incident report ID.',
    };
  }
  const normalizedReportId = reportId.trim();

  try {
    // Retrieve user role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    if (profileError) console.error('Failed to retrieve profile for incident attachment access:', profileError);

    // Retrieve report metadata
    const { data: report, error: reportError } = await supabase
      .from('incident_reports')
      .select('id, reporter_profile_id, attachment_path, attachment_name')
      .eq('id', normalizedReportId)
      .maybeSingle();

    if (reportError || !report) {
      if (reportError) console.error('Failed to retrieve incident report for attachment download:', reportError);
      return {
        success: false,
        signedUrl: null,
        error: 'Incident report not found.',
      };
    }

    // Authorization check: User must be either the reporting staff or an administrator
    const isReporter = report.reporter_profile_id === user.id;
    const isAdmin = profile?.role === 'admin';

    if (!isReporter && !isAdmin) {
      return {
        success: false,
        signedUrl: null,
        error: 'Unauthorized: You do not have permission to view this attachment.',
      };
    }

    if (!report.attachment_path) {
      return {
        success: false,
        signedUrl: null,
        error: 'This incident report does not contain an attachment.',
      };
    }

    const result = await getIncidentAttachmentSignedUrl(
      supabase,
      report.attachment_path,
      3600
    );

    if (!result.signedUrl) {
      console.error('Failed to generate incident attachment signed URL:', result.error);
      return {
        success: false,
        signedUrl: null,
        error: 'Unable to prepare the attachment download right now. Please try again.',
      };
    }

    return {
      success: true,
      signedUrl: result.signedUrl,
      fileName: report.attachment_name,
    };
  } catch (error) {
    console.error('Unexpected error while preparing incident attachment download:', error);
    return {
      success: false,
      signedUrl: null,
      error: 'Unable to prepare the attachment download right now. Please try again.',
    };
  }
}

/**
 * 10. Admin Incident Reports Retrieval (For Admin Communication & Review Module)
 * Allows administrators to review all incident reports across all classes.
 */
export async function getAdminIncidentReports(): Promise<GetStaffIncidentReportsResponse> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      reports: [],
      error: 'Authentication required.',
    };
  }

  // Verify admin role
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || !profile || profile.role !== 'admin') {
    return {
      success: false,
      reports: [],
      error: 'Access denied: Administrator privileges required.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('incident_reports')
      .select(`
        id,
        student_id,
        class_id,
        reporter_profile_id,
        staff_id,
        incident_date,
        incident_type,
        description,
        action_taken,
        status,
        admin_notes,
        attachment_path,
        attachment_name,
        attachment_size,
        attachment_mime_type,
        created_at,
        updated_at,
        students ( id, first_name, last_name, admission_number ),
        classes ( id, name ),
        staff ( full_name )
      `)
      .order('incident_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === '42P01') {
        return {
          success: true,
          reports: [],
        };
      }
      console.error('Failed to load admin incident reports:', error);
      return {
        success: false,
        reports: [],
        error: 'Unable to load incident reports right now. Please try again.',
      };
    }

    const reports: IncidentReportItem[] = ((data as unknown as RawIncidentReportRow[]) || []).map((row) => {
      const student = Array.isArray(row.students) ? row.students[0] : row.students;
      const assignedClass = Array.isArray(row.classes) ? row.classes[0] : row.classes;
      const staffEntity = Array.isArray(row.staff) ? row.staff[0] : row.staff;

      return {
        id: row.id,
        student_id: row.student_id,
        student_name: student ? `${student.first_name} ${student.last_name}` : 'Unknown Student',
        student_admission_number: student?.admission_number,
        class_id: row.class_id,
        class_name: assignedClass?.name || 'Class',
        reporter_profile_id: row.reporter_profile_id,
        staff_id: row.staff_id,
        staff_name: staffEntity?.full_name || row.staff_id,
        incident_date: row.incident_date,
        incident_type: row.incident_type,
        description: row.description,
        action_taken: row.action_taken,
        status: row.status,
        admin_notes: row.admin_notes,
        attachment_path: row.attachment_path,
        attachment_name: row.attachment_name,
        attachment_size: row.attachment_size,
        attachment_mime_type: row.attachment_mime_type,
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
    });

    return {
      success: true,
      reports,
    };
  } catch (err) {
    console.error('Unexpected error while loading admin incident reports:', err);
    return {
      success: false,
      reports: [],
      error: 'Unable to load incident reports right now. Please try again.',
    };
  }
}

export async function updateAdminIncidentStatus(params: {
  reportId: string;
  status: 'Submitted' | 'Under Review' | 'Resolved';
  adminNotes?: string;
}): Promise<{ success: boolean; error?: string }> {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { success: false, error: auth.error };
  }

  if (!params || typeof params.reportId !== 'string' || !isValidUuid(params.reportId)) {
    return { success: false, error: 'Invalid incident report ID.' };
  }

  const validStatuses = new Set(['Submitted', 'Under Review', 'Resolved']);
  if (typeof params.status !== 'string' || !validStatuses.has(params.status)) {
    return { success: false, error: 'Invalid status value.' };
  }

  const updatePayload: {
    status: IncidentStatus;
    updated_at: string;
    admin_notes?: string | null;
  } = {
    status: params.status,
    updated_at: new Date().toISOString(),
  };

  if (Object.prototype.hasOwnProperty.call(params, 'adminNotes')) {
    if (typeof params.adminNotes !== 'string' || params.adminNotes.length > 5000) {
      return { success: false, error: 'Administrative notes must be 5,000 characters or fewer.' };
    }
    const trimmedNotes = params.adminNotes.trim();
    updatePayload.admin_notes = trimmedNotes || null;
  }

  const reportId = params.reportId.trim();
  const { data: currentReport, error: currentReportError } = await auth.supabase
    .from('incident_reports')
    .select('id, reporter_profile_id, status, admin_notes')
    .eq('id', reportId)
    .maybeSingle();
  if (currentReportError) {
    console.error('Failed to load incident before admin review update:', currentReportError);
    return { success: false, error: 'Unable to save the incident review. Please try again.' };
  }
  if (!currentReport) {
    return { success: false, error: 'Incident report not found or unavailable.' };
  }

  const statusChanged = currentReport.status !== params.status;
  const notesChanged = Object.prototype.hasOwnProperty.call(params, 'adminNotes') &&
    (currentReport.admin_notes || null) !== (updatePayload.admin_notes || null);
  if (!statusChanged && !notesChanged) {
    return { success: true };
  }

  const { data, error } = await auth.supabase
    .from('incident_reports')
    .update(updatePayload)
    .eq('id', reportId)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('Failed to update admin incident review:', error);
    return { success: false, error: 'Unable to save the incident review. Please try again.' };
  }
  if (!data) {
    return { success: false, error: 'Incident report not found or unavailable.' };
  }

  await insertNotificationsBestEffort(
    auth.supabase,
    [currentReport.reporter_profile_id],
    {
      title: 'Incident report updated',
      message: `Incident ${currentReport.id} status: ${params.status}.`,
      type: 'incident',
      link: '/staff/communication',
    }
  );

  revalidatePath('/admin/communication');
  revalidatePath('/staff/communication');
  return { success: true };
}

export async function getAdminAnnouncements(): Promise<StaffAnnouncementItem[]> {
  const auth = await requireAdminContext();
  if ('error' in auth) return [];

  const { data, error } = await auth.supabase
    .from('announcements')
    .select('id, title, category, content, target_class, published_by, published_at, is_important')
    .order('is_important', { ascending: false })
    .order('published_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch admin announcements:', error.message);
    return [];
  }

  return (data as StaffAnnouncementItem[]) ?? [];
}

export async function createAdminAnnouncement(formData: FormData): Promise<{
  success: boolean;
  error?: string;
  announcement?: StaffAnnouncementItem;
}> {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { success: false, error: auth.error };
  }

  const parsed = await parseAdminAnnouncementForm(formData, auth.supabase);
  if ('error' in parsed) return { success: false, error: parsed.error };
  const { title, category, content, targetClass, isImportant } = parsed;

  for (let attempt = 0; attempt < 5; attempt++) {
    const suffix = String(Math.floor(100 + Math.random() * 900));
    const id = `ANN-${suffix}`;

    const { data, error } = await auth.supabase
      .from('announcements')
      .insert({
        id,
        title,
        category,
        content,
        target_class: targetClass,
        published_by: auth.profile.full_name || 'Administration',
        is_important: isImportant,
      })
      .select('id, title, category, content, target_class, published_by, published_at, is_important')
      .single();

    if (!error) {
      await notifyStaffAboutAnnouncementBestEffort(auth.supabase, data as StaffAnnouncementItem);
      revalidatePath('/admin/communication');
      revalidatePath('/staff/communication');
      revalidatePath('/parent/announcements');
      return { success: true, announcement: data as StaffAnnouncementItem };
    }

    if (error.code !== '23505') {
      console.error('Failed to create admin announcement:', error);
      return { success: false, error: 'Unable to publish the announcement right now. Please try again.' };
    }
  }

  return { success: false, error: 'Failed to generate announcement ID. Please try again.' };
}

type ParsedAdminAnnouncementForm = {
  title: string;
  category: string;
  content: string;
  targetClass: string;
  isImportant: boolean;
};

async function parseAdminAnnouncementForm(
  formData: FormData,
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<ParsedAdminAnnouncementForm | { error: string }> {
  const readText = (name: string): string | null => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : null;
  };

  const title = readText('title');
  const category = readText('category');
  const content = readText('content');
  const targetClass = readText('target_class');
  const importantValue = formData.get('is_important');

  if (title === null || content === null || category === null || targetClass === null) {
    return { error: 'Invalid announcement form data.' };
  }
  if (!title || title.length > 200) {
    return { error: 'Title is required and must be 200 characters or fewer.' };
  }
  if (!content || content.length > 10000) {
    return { error: 'Message content is required and must be 10,000 characters or fewer.' };
  }
  if (category.length > 100) {
    return { error: 'Category must be 100 characters or fewer.' };
  }
  if (importantValue !== null && importantValue !== 'on') {
    return { error: 'Invalid announcement importance value.' };
  }

  const normalizedTarget = targetClass || 'All Classes';
  const standardAudience = ['All Classes', 'Staff', 'Parents'].find(
    (audience) => audience.toLowerCase() === normalizedTarget.toLowerCase()
  );
  let validatedTarget = standardAudience || null;
  if (!validatedTarget) {
    const { data: classRecords, error } = await supabase
      .from('classes')
      .select('name')
      .order('name', { ascending: true });

    if (error) {
      console.error('Failed to validate announcement audience class:', error);
      return { error: 'Unable to validate the selected audience. Please try again.' };
    }
    const exactClass = (classRecords || []).find(
      (item) => item.name.trim().toLowerCase() === normalizedTarget.toLowerCase()
    );
    if (!exactClass) return { error: 'Select a supported audience or an existing class.' };
    validatedTarget = exactClass.name;
  }
  if (!validatedTarget) return { error: 'Select a supported audience or an existing class.' };

  return {
    title,
    category: category || 'General',
    content,
    targetClass: validatedTarget,
    isImportant: importantValue === 'on',
  };
}

export async function updateAdminAnnouncement(formData: FormData): Promise<{
  success: boolean;
  error?: string;
  announcement?: StaffAnnouncementItem;
}> {
  const auth = await requireAdminContext();
  if ('error' in auth) return { success: false, error: 'Administrator access is required.' };

  const id = formData.get('id');
  if (typeof id !== 'string' || !/^ANN-\d{3}$/.test(id)) {
    return { success: false, error: 'Invalid announcement ID.' };
  }
  const parsed = await parseAdminAnnouncementForm(formData, auth.supabase);
  if ('error' in parsed) return { success: false, error: parsed.error };

  try {
    const { data: existing, error: existingError } = await auth.supabase
      .from('announcements')
      .select('id, title, category, content, target_class, published_by, published_at, is_important')
      .eq('id', id)
      .maybeSingle();
    if (existingError) {
      console.error('Failed to load announcement before update:', existingError);
      return { success: false, error: 'Unable to update the announcement right now. Please try again.' };
    }
    if (!existing) return { success: false, error: 'Announcement not found or no longer available.' };

    const materiallyChanged =
      existing.title !== parsed.title ||
      existing.category !== parsed.category ||
      existing.content !== parsed.content ||
      (existing.target_class || 'All Classes') !== parsed.targetClass ||
      existing.is_important !== parsed.isImportant;
    if (!materiallyChanged) {
      return { success: true, announcement: existing as StaffAnnouncementItem };
    }

    const { data, error } = await auth.supabase
      .from('announcements')
      .update({
        title: parsed.title,
        category: parsed.category,
        content: parsed.content,
        target_class: parsed.targetClass,
        is_important: parsed.isImportant,
      })
      .eq('id', id)
      .select('id, title, category, content, target_class, published_by, published_at, is_important')
      .maybeSingle();

    if (error) {
      console.error('Failed to update admin announcement:', error);
      return { success: false, error: 'Unable to update the announcement right now. Please try again.' };
    }
    if (!data) return { success: false, error: 'Announcement not found or no longer available.' };

    await notifyStaffAboutAnnouncementBestEffort(auth.supabase, data as StaffAnnouncementItem, true);
    revalidatePath('/admin/communication');
    revalidatePath('/staff/communication');
    revalidatePath('/parent/announcements');
    return { success: true, announcement: data as StaffAnnouncementItem };
  } catch (error) {
    console.error('Unexpected error while updating admin announcement:', error);
    return { success: false, error: 'Unable to update the announcement right now. Please try again.' };
  }
}

export async function deleteAdminAnnouncement(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const auth = await requireAdminContext();
  if ('error' in auth) return { success: false, error: 'Administrator access is required.' };
  if (typeof id !== 'string' || !/^ANN-\d{3}$/.test(id)) {
    return { success: false, error: 'Invalid announcement ID.' };
  }

  try {
    const { data, error } = await auth.supabase
      .from('announcements')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error) {
      console.error('Failed to delete admin announcement:', error);
      return { success: false, error: 'Unable to delete the announcement right now. Please try again.' };
    }
    if (!data) return { success: false, error: 'Announcement not found or no longer available.' };

    revalidatePath('/admin/communication');
    revalidatePath('/staff/communication');
    revalidatePath('/parent/announcements');
    return { success: true };
  } catch (error) {
    console.error('Unexpected error while deleting admin announcement:', error);
    return { success: false, error: 'Unable to delete the announcement right now. Please try again.' };
  }
}
