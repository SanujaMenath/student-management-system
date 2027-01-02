'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminContext } from '@/lib/auth/guards';

// Deletes a class. A class that still has students cannot be deleted, so
// children are never left without a class by accident.
export async function deleteClass(id: number) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  if (!Number.isSafeInteger(id) || id < 1) {
    return { error: 'Invalid class ID.' };
  }

  const { count, error: countError } = await auth.supabase
    .from('students')
    .select('id', { count: 'exact', head: true })
    .eq('class_id', id);

  if (countError) {
    console.error('Error checking class students:', countError.message);
    return { error: 'Could not check the class. Please try again.' };
  }

  if ((count ?? 0) > 0) {
    return {
      error: `This class still has ${count} student${count === 1 ? '' : 's'}. Move them to another class first.`,
    };
  }

  const { error } = await auth.supabase.from('classes').delete().eq('id', id);

  if (error) {
    console.error('Error deleting class:', error.message);
    // 23503 = the class is still used by other records (e.g. learning materials)
    if (error.code === '23503') {
      return {
        error: 'This class is still used by other records, such as learning materials. Remove those first.',
      };
    }
    return { error: 'Could not delete the class. Please try again.' };
  }

  revalidatePath('/admin/classes');
  revalidatePath('/admin/dashboard');
  return { success: true };
}