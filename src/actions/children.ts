'use server';

import { createClient } from '@/lib/supabase/server';
import { getLearningMaterialSignedUrl } from '@/lib/learning-materials-storage';
import type { LearningMaterialItem } from '@/types/learning-materials';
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
  class_id?: number | null;
  status: string;
  classes: {
    id?: number;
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

export interface ChildProgressRecord {
  id: string;
  student_id: string;
  learning_area: string;
  progress_level: string;
  teacher_note: string | null;
  recorded_at: string;
}

export interface ParentAnnouncementRecord {
  id: string;
  title: string;
  category: string;
  content: string;
  target_class: string | null;
  published_by: string | null;
  published_at: string;
  is_important: boolean;
}

export interface ParentEventRecord {
  id: string;
  title: string;
  event_date: string;
  event_time: string;
  location: string;
  status: string;
  description: string | null;
}

export interface ParentInvoiceRecord {
  id: string;
  invoice_number: string;
  student_id: string;
  term: string;
  billing_month: string;
  amount: number;
  amount_paid: number;
  due_date: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  paid_at: string | null;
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
       blood_group, allergies, emergency_contact, class_id, status,
       classes:class_id ( id, name, room_number, teacher:teacher_id ( full_name ) ),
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

export async function getMyChildrenForLearning(): Promise<ParentLearningChildrenResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: 'Authentication required. Please log in to view learning management.',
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
      error: 'Access denied. Only parent accounts can view learning management.',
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
      error: `Failed to retrieve children: ${error.message}`,
    };
  }

  interface LearningChildRow {
    id: string;
    first_name: string;
    last_name: string;
    class_id: number | string | null;
    classes: { name: string } | null;
  }

  const children: ParentLearningChild[] = (
    (data ?? []) as unknown as LearningChildRow[]
  ).map((child) => ({
    id: child.id,
    first_name: child.first_name,
    last_name: child.last_name,
    class_id: child.class_id === null ? null : Number(child.class_id),
    class_name: child.classes?.name ?? null,
  }));

  return { success: true, children };
}

export async function getMyChildProgress(
  studentId: string
): Promise<ChildProgressRecord[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('student_progress')
    .select('id, student_id, learning_area, progress_level, teacher_note, recorded_at')
    .eq('student_id', studentId)
    .order('recorded_at', { ascending: false });

  if (error) {
    console.error('Error fetching student progress:', error.message);
    return [];
  }
  return (data as ChildProgressRecord[]) ?? [];
}

export async function getParentAnnouncements(): Promise<ParentAnnouncementRecord[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const children = await getMyChildren();
  const childClassNames = new Set(
    children
      .map((c) => c.classes?.name?.trim().toLowerCase())
      .filter((name): name is string => Boolean(name))
  );

  const { data, error } = await supabase
    .from('announcements')
    .select('id, title, category, content, target_class, published_by, published_at, is_important')
    .order('is_important', { ascending: false })
    .order('published_at', { ascending: false });

  if (error) {
    console.error('Error fetching announcements:', error.message);
    return [];
  }

  return ((data as ParentAnnouncementRecord[]) ?? []).filter((item) => {
    const target = (item.target_class || '').trim().toLowerCase();
    if (!target || target === 'all classes' || target === 'parents') {
      return true;
    }
    return childClassNames.has(target);
  });
}

export async function getParentLearningMaterials(
  subjectFilter?: string
): Promise<LearningMaterialItem[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  let query = supabase
    .from('learning_materials')
    .select(`
      id,
      title,
      description,
      subject,
      class_id,
      storage_path,
      file_name,
      file_size,
      file_type,
      uploaded_by,
      created_at,
      updated_at,
      classes:class_id ( name )
    `)
    .order('created_at', { ascending: false });

  if (subjectFilter) {
    query = query.eq('subject', subjectFilter);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching parent learning materials:', error.message);
    return [];
  }

  return (
    (data as unknown as Array<
      LearningMaterialItem & { classes?: { name: string } | null }
    >) ?? []
  ).map((row) => ({
    ...row,
    class_id: Number(row.class_id),
    file_size: Number(row.file_size),
    class_name: row.classes?.name ?? null,
  }));
}

export async function getParentMaterialDownloadUrl(
  materialId: string
): Promise<{ signedUrl: string | null; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { signedUrl: null, error: 'Authentication required.' };
  }

  const { data: material, error } = await supabase
    .from('learning_materials')
    .select('id, storage_path')
    .eq('id', materialId)
    .maybeSingle();

  if (error || !material) {
    return { signedUrl: null, error: 'Learning material not found or inaccessible.' };
  }

  const signed = await getLearningMaterialSignedUrl(
    supabase,
    material.storage_path,
    3600
  );
  return { signedUrl: signed.signedUrl, error: signed.error ?? undefined };
}

export async function getParentEvents(): Promise<ParentEventRecord[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('events')
    .select('id, title, event_date, event_time, location, status, description')
    .in('status', ['Parents notified', 'Scheduled'])
    .order('event_date', { ascending: true });

  if (error) {
    console.error('Error fetching parent events:', error.message);
    return [];
  }

  return (data as ParentEventRecord[]) ?? [];
}

export async function getParentInvoices(): Promise<ParentInvoiceRecord[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('fee_invoices')
    .select('id, invoice_number, student_id, term, billing_month, amount, amount_paid, due_date, status, paid_at')
    .order('due_date', { ascending: false });

  if (error) {
    console.error('Error fetching parent invoices:', error.message);
    return [];
  }

  return (data as ParentInvoiceRecord[]) ?? [];
}
