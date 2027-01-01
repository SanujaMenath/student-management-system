'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { requireAdminContext } from '@/lib/auth/guards';

export type AdmissionStatus =
  | 'Pending Review'
  | 'Interview Scheduled'
  | 'Approved'
  | 'Rejected';

const VALID_ADMISSION_STATUSES: readonly AdmissionStatus[] = [
  'Pending Review',
  'Interview Scheduled',
  'Approved',
  'Rejected',
];

export interface AdmissionRecord {
  id: number;
  child_name: string;
  date_of_birth: string;
  program: string;
  parent_name: string;
  parent_phone: string;
  parent_email: string | null;
  status: AdmissionStatus;
  created_at: string;
}

export async function getAdmissions(): Promise<AdmissionRecord[]> {
  const auth = await requireAdminContext();
  if ('error' in auth) return [];

  const { data, error } = await auth.supabase
    .from('admissions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching admissions:', error.message);
    return [];
  }
  return (data as AdmissionRecord[]) ?? [];
}

export async function updateAdmissionStatus(id: number, status: AdmissionStatus) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  if (!Number.isSafeInteger(id) || id < 1) {
    return { error: 'Invalid admission ID.' };
  }

  if (!VALID_ADMISSION_STATUSES.includes(status)) {
    return { error: 'Invalid admission status.' };
  }

  const { error } = await auth.supabase
    .from('admissions')
    .update({ status })
    .eq('id', id);

  if (error) {
    console.error('Error updating admission:', error.message);
    return { error: error.message };
  }

  revalidatePath('/admin/admissions');
  revalidatePath('/admin/dashboard');
  return { success: true };
}

// For the public admissions form on the website
export async function submitAdmission(formData: FormData) {
  const supabase = await createClient();

  const childName = (formData.get('child_name') as string)?.trim();
  const dateOfBirth = (formData.get('date_of_birth') as string)?.trim();
  const program = (formData.get('program') as string)?.trim();
  const parentName = (formData.get('parent_name') as string)?.trim();
  const parentPhone = (formData.get('parent_phone') as string)?.trim();
  const parentEmail = (formData.get('parent_email') as string)?.trim() || null;

  if (!childName || !dateOfBirth || !program || !parentName || !parentPhone) {
    return { error: 'Please provide all mandatory fields.' };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    return { error: 'Please provide a valid date of birth.' };
  }

  if (parentEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail)) {
    return { error: 'Please provide a valid parent email address.' };
  }

  const { error } = await supabase.from('admissions').insert({
    child_name: childName,
    date_of_birth: dateOfBirth,
    program,
    parent_name: parentName,
    parent_phone: parentPhone,
    parent_email: parentEmail,
    status: 'Pending Review',
  });

  if (error) return { error: error.message };

  revalidatePath('/admin/admissions');
  revalidatePath('/admin/dashboard');
  return { success: true };
}
