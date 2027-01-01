'use server';

import { createClient } from '@/lib/supabase/server';

const PHOTO_BUCKET = 'student-photos';
const PHOTO_PATH_PATTERN =
  /^[0-9a-fA-F-]{36}\/[A-Za-z0-9_.-]+\.(jpg|jpeg|png|webp)$/;

type ActionResult = { success: true } | { success: false; error: string };

// Returns a temporary link to the child's photo, or null when there is none
// (or when the photo column has not been added to the database yet).
export async function getChildPhotoUrl(studentId: string): Promise<string | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('students')
    .select('photo_path')
    .eq('id', studentId)
    .maybeSingle();

  if (error || !data?.photo_path) return null;

  const { data: signed } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrl(data.photo_path, 60 * 60);

  return signed?.signedUrl ?? null;
}

// Called after the browser has uploaded the photo to storage.
export async function setChildPhoto(
  studentId: string,
  path: string
): Promise<ActionResult> {
  if (!PHOTO_PATH_PATTERN.test(path) || !path.startsWith(`${studentId}/`)) {
    return { success: false, error: 'Invalid photo.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Please log in again.' };

  const { data: before } = await supabase
    .from('students')
    .select('photo_path')
    .eq('id', studentId)
    .maybeSingle();

  const { error } = await supabase.rpc('set_child_photo', {
    p_student_id: studentId,
    p_path: path,
  });

  if (error) {
    // The upload succeeded but saving failed, so remove the orphan file
    await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    return { success: false, error: 'Could not save the photo.' };
  }

  // Remove the previous photo so old files do not pile up
  if (before?.photo_path && before.photo_path !== path) {
    await supabase.storage.from(PHOTO_BUCKET).remove([before.photo_path]);
  }

  return { success: true };
}

// Sends the parent's message to every admin as a notification.
export async function requestChildUpdate(
  studentId: string,
  message: string
): Promise<ActionResult> {
  const text = message.trim();
  if (text.length < 5) {
    return { success: false, error: 'Please describe what should be updated.' };
  }
  if (text.length > 500) {
    return { success: false, error: 'Please keep the message under 500 characters.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Please log in again.' };

  const { data, error } = await supabase.rpc('request_child_update', {
    p_student_id: studentId,
    p_message: text,
  });

  if (error) {
    console.error('Error sending update request:', error.message);
    return { success: false, error: 'Could not send your request. Please try again.' };
  }
  if (!data) {
    return { success: false, error: 'No administrator is available to receive the request.' };
  }

  return { success: true };
}