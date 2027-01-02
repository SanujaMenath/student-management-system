'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminContext } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { forgotPasswordSchema, passwordSchema } from '@/lib/validations/auth';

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
  const emailResult = forgotPasswordSchema.safeParse({
    email: formData.get('email'),
  });
  const email = emailResult.success ? emailResult.data.email.toLowerCase() : '';
  const password = formData.get('temporary_password');
  const status = ((formData.get('status') as string)?.trim() || 'Active') as StaffStatus;

  if (!fullName || !role || !contact) {
    return { error: 'Full name, role, and contact number are required.' };
  }

  if (!emailResult.success) {
    return { error: 'Enter a valid staff email address.' };
  }

  const passwordResult = passwordSchema.safeParse(password);
  if (!passwordResult.success) {
    return {
      error: passwordResult.error.issues[0]?.message ?? 'Enter a valid temporary password.',
    };
  }

  if (!VALID_STAFF_STATUSES.includes(status)) {
    return { error: 'Invalid staff status.' };
  }

  const supabaseAdmin = createAdminClient();
  const { data: createdUser, error: createUserError } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password: passwordResult.data,
      email_confirm: true,
      user_metadata: { full_name: fullName, role: 'staff' },
    });

  if (createUserError || !createdUser.user) {
    return { error: createUserError?.message ?? 'Unable to create the staff account.' };
  }

  const userId = createdUser.user.id;
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .update({
      role: 'staff',
      full_name: fullName,
      phone: contact,
      email,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('id')
    .maybeSingle();

  if (profileError || !profile) {
    const cleanup = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (cleanup.error) {
      console.error('Failed to clean up staff auth user after profile update failure:', cleanup.error.message);
    }
    return {
      error: cleanup.error
        ? 'Unable to save the staff profile, and its auth account could not be removed. Contact an administrator.'
        : profileError?.message ?? 'Unable to save the staff profile.',
    };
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
        profile_id: userId,
        user_id: userId,
      })
      .select('id, full_name, role, assigned_class, contact, status, profile_id, created_at')
      .single();

    if (!error) {
      revalidatePath('/admin/staff');
      revalidatePath('/admin/classes');
      revalidatePath('/admin/dashboard');
      return {
        success: true,
        member: data as StaffDirectoryRecord,
        credentials: { email, temporaryPassword: passwordResult.data },
      };
    }

    if (error.code !== '23505') {
      const cleanup = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (cleanup.error) {
        console.error('Failed to clean up staff auth user after staff insert failure:', cleanup.error.message);
      }
      return {
        error: cleanup.error
          ? `${error.message} The auth account could not be removed; contact an administrator.`
          : error.message,
      };
    }
  }

  const cleanup = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (cleanup.error) {
    console.error('Failed to clean up staff auth user after staff ID retries:', cleanup.error.message);
    return {
      error: 'Could not generate a unique staff ID, and the auth account could not be removed. Contact an administrator.',
    };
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