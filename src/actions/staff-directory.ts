'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminContext } from '@/lib/auth/guards';

export type StaffStatus = 'Active' | 'On leave' | 'Inactive';

export interface StaffDirectoryRecord {
  id: string;
  full_name: string;
  role: string;
  assigned_class: string | null;
  contact: string;
  status: StaffStatus;
  profile_id: string | null;
  created_at: string;
}

const VALID_STAFF_STATUSES: readonly StaffStatus[] = ['Active', 'On leave', 'Inactive'];

export async function getStaffDirectory(): Promise<StaffDirectoryRecord[]> {
  const auth = await requireAdminContext();
  if ('error' in auth) return [];

  const { data, error } = await auth.supabase
    .from('staff')
    .select('id, full_name, role, assigned_class, contact, status, profile_id, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching staff directory:', error.message);
    return [];
  }

  return (data as StaffDirectoryRecord[]) ?? [];
}

export async function createStaffMember(formData: FormData) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const fullName = (formData.get('full_name') as string)?.trim();
  const role = (formData.get('role') as string)?.trim();
  const assignedClass = (formData.get('assigned_class') as string)?.trim() || null;
  const contact = (formData.get('contact') as string)?.trim();
  const status = ((formData.get('status') as string)?.trim() || 'Active') as StaffStatus;

  if (!fullName || !role || !contact) {
    return { error: 'Full name, role, and contact number are required.' };
  }

  if (!VALID_STAFF_STATUSES.includes(status)) {
    return { error: 'Invalid staff status.' };
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const suffix = String(Math.floor(100 + Math.random() * 900));
    const id = `STF-${suffix}`;

    const { data, error } = await auth.supabase
      .from('staff')
      .insert({
        id,
        full_name: fullName,
        role,
        assigned_class: assignedClass,
        contact,
        status,
      })
      .select('id, full_name, role, assigned_class, contact, status, profile_id, created_at')
      .single();

    if (!error) {
      revalidatePath('/admin/staff');
      revalidatePath('/admin/classes');
      revalidatePath('/admin/dashboard');
      return { success: true, member: data as StaffDirectoryRecord };
    }

    if (error.code !== '23505') {
      return { error: error.message };
    }
  }

  return { error: 'Could not generate a unique staff ID. Please try again.' };
}

export async function updateStaffMemberStatus(id: string, status: StaffStatus) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  if (!id || !VALID_STAFF_STATUSES.includes(status)) {
    return { error: 'Invalid staff ID or status.' };
  }

  const { error } = await auth.supabase
    .from('staff')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/admin/staff');
  revalidatePath('/admin/classes');
  revalidatePath('/admin/dashboard');
  return { success: true };
}

export async function deleteStaffMember(id: string) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  return { success: true };
}

export async function deleteStaffMember(id: string) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const trimmedId = id?.trim();
  if (!trimmedId || !/^STF-\d+$/.test(trimmedId)) {
    return { error: 'Invalid staff ID format.' };
  }

  return { success: true };
}

export async function deleteStaffMember(id: string) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const trimmedId = id?.trim();
  if (!trimmedId || !/^STF-\d+$/.test(trimmedId)) {
    return { error: 'Invalid staff ID format.' };
  }

  const { error: unassignError } = await auth.supabase
    .from('classes')
    .update({ teacher_id: null })
    .eq('teacher_id', trimmedId);

  if (unassignError) {
    return { error: `Failed to unassign classes: ${unassignError.message}` };
  }

  return { success: true };
}

export async function deleteStaffMember(id: string) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const trimmedId = id?.trim();
  if (!trimmedId || !/^STF-\d+$/.test(trimmedId)) {
    return { error: 'Invalid staff ID format.' };
  }

  const { error: unassignError } = await auth.supabase
    .from('classes')
    .update({ teacher_id: null })
    .eq('teacher_id', trimmedId);

  if (unassignError) {
    return { error: `Failed to unassign classes: ${unassignError.message}` };
  }

  const { error } = await auth.supabase
    .from('staff')
    .delete()
    .eq('id', trimmedId);

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function deleteStaffMember(id: string) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const trimmedId = id?.trim();
  if (!trimmedId || !/^STF-\d+$/.test(trimmedId)) {
    return { error: 'Invalid staff ID format.' };
  }

  const { error: unassignError } = await auth.supabase
    .from('classes')
    .update({ teacher_id: null })
    .eq('teacher_id', trimmedId);

  if (unassignError) {
    return { error: `Failed to unassign classes: ${unassignError.message}` };
  }

  const { error } = await auth.supabase
    .from('staff')
    .delete()
    .eq('id', trimmedId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/admin/staff');
  revalidatePath('/admin/classes');
  revalidatePath('/admin/dashboard');
  return { success: true };
}