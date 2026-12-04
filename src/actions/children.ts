'use server';

import { createClient } from '@/lib/supabase/server';
import type {
  ParentLearningChild,
  ParentLearningChildrenResult,
} from '@/types/parent-learning-management';

export interface ChildRecord {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  blood_group: string | null;
  allergies: string | null;
  emergency_contact: string;
  status: string;
  classes: {
    name: string;
    room_number: string | null;
    teacher: { full_name: string } | null;
  } | null;
  parent: {
    full_name: string;
    phone: string | null;
    email: string | null;
  } | null;
}

// Returns the children linked to the logged-in parent
export async function getMyChildren(): Promise<ChildRecord[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('students')
    .select(
      `id, admission_number, first_name, last_name, date_of_birth, gender,
       blood_group, allergies, emergency_contact, status,
       classes:class_id ( name, room_number, teacher:teacher_id ( full_name ) ),
       parent:parent_id ( full_name, phone, email )`
    )
    .eq('parent_id', user.id)
    .order('first_name', { ascending: true });

  if (error) {
    console.error('Error fetching children:', error.message);
    return [];
  }
  return (data as unknown as ChildRecord[]) ?? [];
}

interface ParentLearningChildRow {
  id: string;
  first_name: string;
  last_name: string;
  class_id: number | string | null;
  classes: { name: string } | null;
}

export async function getMyChildrenForLearning(): Promise<ParentLearningChildrenResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: 'Authentication required. Please log in to view learning materials.',
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    return {
      success: false,
      error: `Failed to verify parent account: ${profileError.message}`,
    };
  }

  if (!profile || profile.role !== 'parent') {
    return {
      success: false,
      error: 'Access denied. Only parent accounts can view child learning details.',
    };
  }

  const { data, error } = await supabase
    .from('students')
    .select('id, first_name, last_name, class_id, classes:class_id ( name )')
    .eq('parent_id', user.id)
    .order('first_name', { ascending: true });

  if (error) {
    return {
      success: false,
      error: `Failed to retrieve your children: ${error.message}`,
    };
  }

  const rows = (data ?? []) as unknown as ParentLearningChildRow[];
  const children: ParentLearningChild[] = rows.map((row) => ({
    id: row.id,
    first_name: row.first_name,
    last_name: row.last_name,
    class_id: row.class_id === null ? null : Number(row.class_id),
    class_name: row.classes?.name ?? null,
  }));

  return {
    success: true,
    children,
  };
}
