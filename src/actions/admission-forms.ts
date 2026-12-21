'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { requireAdminContext } from '@/lib/auth/guards';

const BUCKET = 'admission-forms';
const MAX_BYTES = 5 * 1024 * 1024;

export interface AdmissionFormInfo {
  id: number;
  file_name: string;
  file_size: number | null;
  created_at: string;
  url: string;
}

// Public: used by the admin page and by the visitor "Explore admissions" page
export async function getCurrentAdmissionForm(): Promise<AdmissionFormInfo | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('admission_forms')
    .select('id, file_name, file_path, file_size, created_at')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Error fetching admission form:', error.message);
    return null;
  }
  if (!data) return null;

  // `download` makes the browser save the file with its original name
  const { data: pub } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(data.file_path, { download: data.file_name });

  return {
    id: data.id as number,
    file_name: data.file_name as string,
    file_size: (data.file_size as number | null) ?? null,
    created_at: data.created_at as string,
    url: pub.publicUrl,
  };
}

// Admin only. The browser uploads the PDF straight to Storage (avoids the
// server-action size limit), then calls this to record it as the current form.
export async function saveAdmissionForm(input: {
  filePath: string;
  fileName: string;
  fileSize: number;
}) {
  const auth = await requireAdminContext();
  if ('error' in auth) return { error: auth.error };

  const { filePath, fileName, fileSize } = input;

  if (
    typeof filePath !== 'string' ||
    !filePath.startsWith('forms/') ||
    filePath.includes('..') ||
    !filePath.toLowerCase().endsWith('.pdf')
  ) {
    return { error: 'Invalid file path.' };
  }
  if (!fileName?.trim()) return { error: 'Invalid file name.' };
  if (!Number.isFinite(fileSize) || fileSize < 1 || fileSize > MAX_BYTES) {
    return { error: 'The file must be a PDF of 5 MB or less.' };
  }

  const { data: inserted, error: insertError } = await auth.supabase
    .from('admission_forms')
    .insert({ file_name: fileName.trim(), file_path: filePath, file_size: fileSize })
    .select('id')
    .single();

  if (insertError || !inserted) {
    console.error('Error saving admission form:', insertError?.message);
    return { error: insertError?.message ?? 'Could not save the form.' };
  }

  // Keep only the newest form: delete older rows and their files
  const { data: older } = await auth.supabase
    .from('admission_forms')
    .select('id, file_path')
    .neq('id', inserted.id);

  if (older && older.length > 0) {
    await auth.supabase.storage.from(BUCKET).remove(older.map((o) => o.file_path as string));
    await auth.supabase
      .from('admission_forms')
      .delete()
      .in('id', older.map((o) => o.id as number));
  }

  revalidatePath('/admin/admissions');
  revalidatePath('/admissions');
  return { success: true };
}

// Admin only: remove the current form so visitors see "not available yet"
export async function removeAdmissionForm() {
  const auth = await requireAdminContext();
  if ('error' in auth) return { error: auth.error };

  const { data: rows, error } = await auth.supabase
    .from('admission_forms')
    .select('id, file_path');

  if (error) {
    console.error('Error loading admission forms:', error.message);
    return { error: error.message };
  }

  if (rows && rows.length > 0) {
    await auth.supabase.storage.from(BUCKET).remove(rows.map((r) => r.file_path as string));

    const { error: deleteError } = await auth.supabase
      .from('admission_forms')
      .delete()
      .in('id', rows.map((r) => r.id as number));

    if (deleteError) {
      console.error('Error removing admission form:', deleteError.message);
      return { error: deleteError.message };
    }
  }

  revalidatePath('/admin/admissions');
  revalidatePath('/admissions');
  return { success: true };
}