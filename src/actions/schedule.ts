'use server';

import { createClient } from '@/lib/supabase/server';
import { toISODate } from '@/lib/fees';
import type { AssignedClassSchedule } from '@/lib/schedule';

export interface StaffEventItem {
  id: string;
  title: string;
  event_date: string;
  event_time: string;
  location: string;
  status: 'Parents notified' | 'Scheduled' | 'Draft' | 'Planning';
  description: string | null;
}

export interface GetStaffScheduleResponse {
  success: boolean;
  staffName?: string;
  staffRole?: string;
  classes: AssignedClassSchedule[];
  upcomingEvents: StaffEventItem[];
  error?: string;
}

/**
 * Loads the authenticated staff member's assigned classes (teaching timetable)
 * and upcoming institute events (excluding Draft events).
 * Follows the exact identity resolution chain used in communication.ts:
 * auth.users -> profiles(role='staff' | 'admin') -> staff(profile_id) -> classes(teacher_id).
 */
export async function getStaffSchedule(): Promise<GetStaffScheduleResponse> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      classes: [],
      upcomingEvents: [],
      error: 'Authentication required. Please log in to view your schedule.',
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    return {
      success: false,
      classes: [],
      upcomingEvents: [],
      error: 'User profile not found. Please contact administration.',
    };
  }

  if (profile.role !== 'staff' && profile.role !== 'admin') {
    return {
      success: false,
      classes: [],
      upcomingEvents: [],
      error: 'Access denied. Only staff members can view the teaching schedule.',
    };
  }

  const { data: staff, error: staffError } = await supabase
    .from('staff')
    .select('id, full_name, role, status')
    .eq('profile_id', user.id)
    .maybeSingle();

  if (staffError) {
    return {
      success: false,
      classes: [],
      upcomingEvents: [],
      error: `Failed to load staff record: ${staffError.message}`,
    };
  }

  let classes: AssignedClassSchedule[] = [];
  if (staff) {
    const { data: classRows, error: classesError } = await supabase
      .from('classes')
      .select('id, name, room_number, age_group, schedule, capacity')
      .eq('teacher_id', staff.id)
      .order('name', { ascending: true });

    if (classesError) {
      return {
        success: false,
        classes: [],
        upcomingEvents: [],
        error: `Failed to load assigned classes: ${classesError.message}`,
      };
    }

    classes = (classRows ?? []) as AssignedClassSchedule[];
  }

  const todayISO = toISODate();
  const { data: eventsData, error: eventsError } = await supabase
    .from('events')
    .select('id, title, event_date, event_time, location, status, description')
    .gte('event_date', todayISO)
    .neq('status', 'Draft')
    .order('event_date', { ascending: true });

  if (eventsError) {
    return {
      success: false,
      staffName: staff?.full_name ?? profile.full_name,
      staffRole: staff?.role ?? 'Staff Member',
      classes,
      upcomingEvents: [],
      error: `Failed to load upcoming events: ${eventsError.message}`,
    };
  }

  return {
    success: true,
    staffName: staff?.full_name ?? profile.full_name,
    staffRole: staff?.role ?? 'Staff Member',
    classes,
    upcomingEvents: (eventsData ?? []) as StaffEventItem[],
  };
}
