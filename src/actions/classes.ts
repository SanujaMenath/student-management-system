'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminContext } from '@/lib/auth/guards';

export interface ClassRecord {
  id: number;
  name: string;
  age_group: string | null;
  room_number: string | null;
  capacity: number;
  schedule: string | null;
  teacher_id: string | null;
  teacher?: { full_name: string } | null;
  students?: { count: number }[];
}

export async function getClassOverview(): Promise<ClassRecord[]> {
  const auth = await requireAdminContext();
  if ('error' in auth) return [];

  const { data, error } = await auth.supabase
    .from('classes')
    .select(
      `id, name, age_group, room_number, capacity, schedule, teacher_id,
       teacher:teacher_id ( full_name ),
       students ( count )`
    )
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching classes:', error.message);
    return [];
  }
  return (data as unknown as ClassRecord[]) ?? [];
}

// Teachers come from the staff table (classes.teacher_id -> staff.id)
export async function getTeacherOptions() {
  const auth = await requireAdminContext();
  if ('error' in auth) return [];

  const { data, error } = await auth.supabase
    .from('staff')
    .select('id, full_name')
    .eq('status', 'Active')
    .order('full_name', { ascending: true });

  if (error) {
    console.error('Error fetching teachers:', error.message);
    return [];
  }
  return data ?? [];
}

export async function createClass(formData: FormData) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const name = (formData.get('name') as string)?.trim();
  const ageGroup = (formData.get('ageGroup') as string)?.trim();
  const room = (formData.get('room') as string)?.trim();
  const schedule = (formData.get('schedule') as string)?.trim() || null;
  const teacherId = (formData.get('teacherId') as string)?.trim() || null;
  const capacity = parseInt(formData.get('capacity') as string, 10);

  if (!name || !ageGroup || !room || !Number.isSafeInteger(capacity) || capacity < 1) {
    return { error: 'Please provide all mandatory fields and a capacity of at least 1.' };
  }

  const { error } = await auth.supabase.from('classes').insert({
    name,
    age_group: ageGroup,
    room_number: room,
    schedule,
    teacher_id: teacherId,
    capacity,
  });

  if (error) {
    console.error('Error creating class:', error.message);
    return { error: error.message };
  }

  revalidatePath('/admin/classes');
  revalidatePath('/admin/dashboard');
  return { success: true };
}

export async function updateClass(id: number, formData: FormData) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  if (!Number.isSafeInteger(id) || id < 1) {
    return { error: 'Invalid class ID.' };
  }

  const name = (formData.get('name') as string)?.trim();
  const ageGroup = (formData.get('ageGroup') as string)?.trim();
  const room = (formData.get('room') as string)?.trim();
  const capacity = parseInt(formData.get('capacity') as string, 10);

  if (!name || !ageGroup || !room) {
    return { error: 'Class name, age group, and room are required.' };
  }

  if (!Number.isSafeInteger(capacity) || capacity < 1) {
    return { error: 'Capacity must be at least 1.' };
  }

  const { error } = await auth.supabase
    .from('classes')
    .update({
      name,
      age_group: ageGroup,
      room_number: room,
      schedule: (formData.get('schedule') as string)?.trim() || null,
      teacher_id: (formData.get('teacherId') as string)?.trim() || null,
      capacity,
    })
    .eq('id', id);

  if (error) {
    console.error('Error updating class:', error.message);
    return { error: error.message };
  }

  revalidatePath('/admin/classes');
  revalidatePath('/admin/dashboard');
  return { success: true };
}
