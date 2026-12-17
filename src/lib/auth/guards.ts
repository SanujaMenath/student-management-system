import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

export type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export type AuthCheckFailure = {
  error: string;
  status: 401 | 403 | 404 | 500;
};

export interface AdminAuthSuccess {
  supabase: SupabaseServerClient;
  user: User;
  profile: { role: string; full_name: string | null };
}

export interface StaffAssignedClassRow {
  id: number;
  name: string;
  room_number: string | null;
  age_group: string | null;
  schedule: string | null;
}

export interface StaffAuthSuccess {
  supabase: SupabaseServerClient;
  user: User;
  profile: { role: string; full_name: string | null };
  staff: { id: string; full_name: string; role: string; status: string };
  classes: StaffAssignedClassRow[];
}

/**
 * Verifies the current caller is authenticated and holds the `admin` role.
 */
export async function requireAdminContext(): Promise<
  AdminAuthSuccess | AuthCheckFailure
> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: 'Authentication required. Please log in to continue.',
      status: 401,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      error: 'User profile not found. Please contact administration.',
      status: 403,
    };
  }

  if (profile.role !== 'admin') {
    return {
      error: 'Access denied. Administrator privileges are required.',
      status: 403,
    };
  }

  return { supabase, user, profile };
}


export async function getAuthenticatedStaffContext(
  operationContext = 'perform staff operations'
): Promise<StaffAuthSuccess | AuthCheckFailure> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: 'Authentication required. Please log in to continue.',
      status: 401,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    return {
      error: 'User profile not found. Please contact administration.',
      status: 404,
    };
  }

  if (profile.role !== 'staff') {
    return {
      error: 'Access denied. Only staff members can perform this action.',
      status: 403,
    };
  }

  const { data: staff, error: staffError } = await supabase
    .from('staff')
    .select('id, full_name, role, status')
    .eq('profile_id', user.id)
    .maybeSingle();

  if (staffError) {
    if (staffError.code === '42703' || staffError.message.includes('profile_id')) {
      return {
        error:
          'Database schema configuration error: column "staff.profile_id" is missing. Please ensure database migration 010_staff_learning_management.sql has been applied to Supabase.',
        status: 500,
      };
    }
    return {
      error: `Failed to query staff record: ${staffError.message}`,
      status: 500,
    };
  }

  if (!staff) {
    return {
      error:
        'Your account is not yet linked to an institutional staff profile. Please contact the administrator to complete your assignment.',
      status: 404,
    };
  }

  if (staff.status !== 'Active') {
    return {
      error: `Your staff account is currently marked as "${staff.status}". Only active teachers can ${operationContext}.`,
      status: 403,
    };
  }

  const { data: classes, error: classesError } = await supabase
    .from('classes')
    .select('id, name, room_number, age_group, schedule')
    .eq('teacher_id', staff.id)
    .order('name', { ascending: true });

  if (classesError) {
    return {
      error: `Failed to retrieve assigned classes: ${classesError.message}`,
      status: 500,
    };
  }

  return {
    supabase,
    user,
    profile,
    staff,
    classes: (classes ?? []) as StaffAssignedClassRow[],
  };
}
