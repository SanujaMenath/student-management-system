'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireAdminContext } from '@/lib/auth/guards';

export type EventStatus = 'Parents notified' | 'Scheduled' | 'Draft' | 'Planning';

export interface EventRecord {
  id: string;
  title: string;
  event_date: string;
  event_time: string;
  location: string;
  status: EventStatus;
  description: string | null;
  created_at: string;
}

const VALID_EVENT_STATUSES: readonly EventStatus[] = [
  'Parents notified',
  'Scheduled',
  'Draft',
  'Planning',
];

export async function getEvents(): Promise<EventRecord[]> {
  const auth = await requireAdminContext();
  if ('error' in auth) return [];

  const { data, error } = await auth.supabase
    .from('events')
    .select('id, title, event_date, event_time, location, status, description, created_at')
    .order('event_date', { ascending: true });

  if (error) {
    console.error('Error fetching events:', error.message);
    return [];
  }

  return (data as EventRecord[]) ?? [];
}

export async function getPublicEvents(): Promise<EventRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('events')
    .select('id, title, event_date, event_time, location, status, description, created_at')
    .in('status', ['Parents notified', 'Scheduled'])
    .order('event_date', { ascending: true });

  if (error) {
    console.error('Error fetching public events:', error.message);
    return [];
  }

  return (data as EventRecord[]) ?? [];
}

export async function createEvent(formData: FormData) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const title = (formData.get('title') as string)?.trim();
  const eventDate = (formData.get('event_date') as string)?.trim();
  const eventTime = (formData.get('event_time') as string)?.trim() || '9:00 AM';
  const location = (formData.get('location') as string)?.trim();
  const description = (formData.get('description') as string)?.trim() || null;
  const notifyParents = formData.get('notify_parents') === 'on';
  const requestedStatus = (formData.get('status') as EventStatus) || (notifyParents ? 'Parents notified' : 'Scheduled');

  if (!title || !eventDate || !location) {
    return { error: 'Event title, date, and location are required.' };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return { error: 'Please provide a valid date in YYYY-MM-DD format.' };
  }

  const status: EventStatus = VALID_EVENT_STATUSES.includes(requestedStatus)
    ? requestedStatus
    : 'Scheduled';

  for (let attempt = 0; attempt < 5; attempt++) {
    const suffix = String(Math.floor(100 + Math.random() * 900));
    const id = `EVT-${suffix}`;

    const { data, error } = await auth.supabase
      .from('events')
      .insert({
        id,
        title,
        event_date: eventDate,
        event_time: eventTime,
        location,
        status,
        description,
      })
      .select()
      .single();

    if (!error) {
      revalidatePath('/admin/events');
      revalidatePath('/admin/dashboard');
      revalidatePath('/parent/events');
      revalidatePath('/events');
      return { success: true, event: data as EventRecord };
    }

    if (error.code !== '23505') {
      return { error: error.message };
    }
  }

  return { error: 'Could not generate a unique event ID. Please try again.' };
}

export async function updateEventStatus(id: string, status: EventStatus) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  if (!id || !VALID_EVENT_STATUSES.includes(status)) {
    return { error: 'Invalid event ID or status.' };
  }

  const { error } = await auth.supabase
    .from('events')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/admin/events');
  revalidatePath('/admin/dashboard');
  revalidatePath('/parent/events');
  revalidatePath('/events');
  return { success: true };
}
