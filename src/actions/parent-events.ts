'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { toISODate } from '@/lib/fees';
import { splitEventsByDate } from '@/lib/schedule';

export interface ParentEventItem {
  id: string;
  title: string;
  event_date: string;
  event_time: string;
  location: string;
  status: 'Parents notified' | 'Scheduled';
  description: string | null;
}

export interface ParentEventNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export interface GetParentEventsResponse {
  success: boolean;
  upcoming: ParentEventItem[];
  past: ParentEventItem[];
  error?: string;
}

export interface GetParentNotificationsResponse {
  success: boolean;
  notifications: ParentEventNotification[];
  unreadCount: number;
  error?: string;
}

const PARENT_EVENTS_PATH = '/parent/events';

async function requireParentUser() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: 'Authentication required. Please log in to continue.' } as const;
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    return { error: 'User profile not found.' } as const;
  }

  if (profile.role !== 'parent' && profile.role !== 'admin') {
    return { error: 'Access denied. Only parents can view this page.' } as const;
  }

  return { supabase, user } as const;
}

function isEventNotification(item: ParentEventNotification): boolean {
  if (item.link && item.link.startsWith('/parent/events')) return true;
  const text = `${item.title} ${item.message}`.toLowerCase();
  return text.includes('event');
}

/**
 * Fetches published institute events ('Scheduled' and 'Parents notified')
 * split into upcoming and past lists.
 */
export async function getParentEvents(): Promise<GetParentEventsResponse> {
  const context = await requireParentUser();
  if ('error' in context) {
    return { success: false, upcoming: [], past: [], error: context.error };
  }

  const { data, error } = await context.supabase
    .from('events')
    .select('id, title, event_date, event_time, location, status, description')
    .in('status', ['Scheduled', 'Parents notified'])
    .order('event_date', { ascending: true });

  if (error) {
    return {
      success: false,
      upcoming: [],
      past: [],
      error: `Failed to load events: ${error.message}`,
    };
  }

  const rows = (data ?? []) as ParentEventItem[];
  const { upcoming, past } = splitEventsByDate(rows, toISODate());

  return { success: true, upcoming, past };
}

/**
 * Fetches event notifications sent to the authenticated parent from public.notifications.
 * Gracefully returns an empty list if migration 012_staff_communication.sql has not been applied.
 */
export async function getParentEventNotifications(): Promise<GetParentNotificationsResponse> {
  const context = await requireParentUser();
  if ('error' in context) {
    return {
      success: false,
      notifications: [],
      unreadCount: 0,
      error: context.error,
    };
  }

  const { data, error } = await context.supabase
    .from('notifications')
    .select('id, title, message, type, is_read, link, created_at')
    .eq('user_id', context.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    if (error.code === '42P01') {
      return { success: true, notifications: [], unreadCount: 0 };
    }
    return {
      success: false,
      notifications: [],
      unreadCount: 0,
      error: `Failed to load notifications: ${error.message}`,
    };
  }

  const all = (data ?? []) as ParentEventNotification[];
  const notifications = all.filter(isEventNotification);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return { success: true, notifications, unreadCount };
}

export async function markParentEventNotificationRead(
  notificationId: string
): Promise<{ success: boolean; error?: string }> {
  const context = await requireParentUser();
  if ('error' in context) return { success: false, error: context.error };

  const { error } = await context.supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', context.user.id);

  if (error && error.code !== '42P01') {
    return { success: false, error: error.message };
  }

  revalidatePath(PARENT_EVENTS_PATH);
  return { success: true };
}

export async function markAllParentEventNotificationsRead(
  notificationIds: string[]
): Promise<{ success: boolean; error?: string }> {
  const context = await requireParentUser();
  if ('error' in context) return { success: false, error: context.error };

  if (notificationIds.length === 0) return { success: true };

  const { error } = await context.supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', context.user.id)
    .in('id', notificationIds);

  if (error && error.code !== '42P01') {
    return { success: false, error: error.message };
  }

  revalidatePath(PARENT_EVENTS_PATH);
  return { success: true };
}
