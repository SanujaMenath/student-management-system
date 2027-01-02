'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminContext, type SupabaseServerClient } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  escapePostgrestFilterPattern,
  isValidUuid,
} from '@/lib/supabase/filter-utils';
import { forgotPasswordSchema, passwordSchema } from '@/lib/validations/auth';

export interface StudentFilters {
  search?: string;
  classId?: number;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface StudentRecord {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  blood_group?: string | null;
  allergies?: string | null;
  emergency_contact: string;
  class_id?: number | null;
  parent_id?: string | null;
  status: 'Active' | 'Needs attention' | 'Inactive' | 'Graduated';
  created_at: string;
  classes?: {
    name: string;
  } | null;
  parent?: {
    full_name: string;
    phone: string | null;
    email?: string | null;
  } | null;
}

export interface PaginatedStudentsResult {
  items: StudentRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const VALID_STATUSES = new Set(['Active', 'Needs attention', 'Inactive', 'Graduated']);

async function ensureClassCapacity(
  supabase: SupabaseServerClient,
  classId: number,
  excludeStudentId?: string
): Promise<string | null> {
  const { data: classroom, error: classErr } = await supabase
    .from('classes')
    .select('id, name, capacity')
    .eq('id', classId)
    .maybeSingle();

  if (classErr || !classroom) {
    return 'Selected class was not found.';
  }

  let countQuery = supabase
    .from('students')
    .select('id', { count: 'exact', head: true })
    .eq('class_id', classId)
    .eq('status', 'Active');

  if (excludeStudentId) {
    countQuery = countQuery.neq('id', excludeStudentId);
  }

  const { count, error: countErr } = await countQuery;
  if (countErr) {
    return 'Unable to verify class capacity.';
  }

  if ((count ?? 0) >= classroom.capacity) {
    return `Class "${classroom.name}" has reached its maximum capacity (${classroom.capacity} students).`;
  }

  return null;
}

async function resolveParentId(
  supabase: SupabaseServerClient,
  explicitParentId: string | null
): Promise<{ id: string | null; error?: string }> {
  if (!explicitParentId || !isValidUuid(explicitParentId)) return { id: null };

  const { data: parent, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'parent')
    .eq('id', explicitParentId)
    .maybeSingle();

  if (error) return { id: null, error: error.message };
  return { id: parent?.id ?? null };
}

// Fetch Students with Optional Filtering (backward-compatible array helper)
export async function getStudents(filters?: StudentFilters): Promise<StudentRecord[]> {
  const result = await getStudentsPaginated({
    ...filters,
    page: filters?.page ?? 1,
    pageSize: filters?.pageSize ?? 200,
  });
  return result.items;
}

// Fetch Paginated Students with Server-Side Filtering
export async function getStudentsPaginated(
  filters?: StudentFilters
): Promise<PaginatedStudentsResult> {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { items: [], total: 0, page: 1, pageSize: 15, totalPages: 1 };
  }

  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(200, Math.max(1, filters?.pageSize ?? 15));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = auth.supabase
    .from('students')
    .select(
      `
      id,
      admission_number,
      first_name,
      last_name,
      date_of_birth,
      gender,
      blood_group,
      allergies,
      emergency_contact,
      class_id,
      parent_id,
      status,
      created_at,
      classes:class_id ( name ),
      parent:parent_id ( full_name, phone, email )
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (filters?.search && filters.search.trim() !== '') {
    const pattern = escapePostgrestFilterPattern(filters.search.trim());
    query = query.or(
      `first_name.ilike.${pattern},last_name.ilike.${pattern},admission_number.ilike.${pattern},emergency_contact.ilike.${pattern}`
    );
  }

  if (filters?.classId) {
    query = query.eq('class_id', filters.classId);
  }

  if (filters?.status && filters.status !== 'All') {
    query = query.eq('status', filters.status);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error('Error fetching students:', error.message);
    return { items: [], total: 0, page, pageSize, totalPages: 1 };
  }

  const total = count ?? 0;
  return {
    items: (data as unknown as StudentRecord[]) ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getStudentById(id: string): Promise<StudentRecord | null> {
  const auth = await requireAdminContext();
  if ('error' in auth || !isValidUuid(id)) {
    return null;
  }

  const { data, error } = await auth.supabase
    .from('students')
    .select(
      `
      id,
      admission_number,
      first_name,
      last_name,
      date_of_birth,
      gender,
      blood_group,
      allergies,
      emergency_contact,
      class_id,
      parent_id,
      status,
      created_at,
      classes:class_id ( name ),
      parent:parent_id ( full_name, phone, email )
    `
    )
    .eq('id', id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as unknown as StudentRecord;
}

export async function getParentOptions() {
  const auth = await requireAdminContext();
  if ('error' in auth) return [];

  const { data, error } = await auth.supabase
    .from('profiles')
    .select('id, full_name, email, phone')
    .eq('role', 'parent')
    .order('full_name', { ascending: true });

  if (error) {
    console.error('Error fetching parent options:', error.message);
    return [];
  }

  return data ?? [];
}

// Fetch Available Classes for Select Dropdowns
export async function getClasses() {
  const auth = await requireAdminContext();
  if ('error' in auth) return [];

  const { data, error } = await auth.supabase
    .from('classes')
    .select('id, name, room_number, capacity')
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching classes:', error.message);
    return [];
  }

  return data ?? [];
}

// Register a New Student
export async function createStudent(formData: FormData) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const firstName = (formData.get('first_name') as string)?.trim();
  const lastName = (formData.get('last_name') as string)?.trim();
  const dateOfBirth = (formData.get('date_of_birth') as string)?.trim();
  const gender = (formData.get('gender') as string)?.trim();
  const emergencyContact = (formData.get('emergency_contact') as string)?.trim();
  const bloodGroup = (formData.get('blood_group') as string)?.trim() || null;
  const allergies = (formData.get('allergies') as string)?.trim() || null;
  const rawClassId = (formData.get('class_id') as string)?.trim();
  const classId = rawClassId ? parseInt(rawClassId, 10) : null;
  const status = (formData.get('status') as string)?.trim() || 'Active';
  const explicitParentId = (formData.get('parent_id') as string)?.trim() || null;
  const parentMode = formData.get('parent_mode');

  if (!firstName || !lastName || !dateOfBirth || !gender || !emergencyContact) {
    return { error: 'Please provide all mandatory fields.' };
  }

  if (!VALID_STATUSES.has(status)) {
    return { error: 'Invalid student status.' };
  }

  if (classId !== null && (!Number.isSafeInteger(classId) || classId < 1)) {
    return { error: 'Invalid class selection.' };
  }

  if (parentMode !== 'create' && parentMode !== 'link') {
    return { error: 'Choose whether to create or link a parent account.' };
  }

  if (classId !== null && status === 'Active') {
    const capacityError = await ensureClassCapacity(auth.supabase, classId);
    if (capacityError) {
      return { error: capacityError };
    }
  }

  let parentId: string | null = null;
  let createdParentId: string | null = null;
  let parentEmail = '';
  let temporaryPassword = '';

  if (parentMode === 'create') {
    const parentFullName = (formData.get('parent_full_name') as string)?.trim();
    parentEmail = ((formData.get('parent_email') as string)?.trim() || '').toLowerCase();
    const parentPhone = (formData.get('parent_phone') as string)?.trim();
    temporaryPassword = formData.get('parent_temporary_password') as string;
    const emailResult = forgotPasswordSchema.safeParse({ email: parentEmail });
    const passwordResult = passwordSchema.safeParse(temporaryPassword);

    if (!parentFullName || !parentPhone || !emailResult.success) {
      return { error: 'Provide the parent’s full name, a valid email, and phone number.' };
    }
    if (!passwordResult.success) {
      return {
        error: passwordResult.error.issues[0]?.message ?? 'Enter a valid temporary password.',
      };
    }

    temporaryPassword = passwordResult.data;
    const supabaseAdmin = createAdminClient();
    const { data: createdUser, error: createUserError } =
      await supabaseAdmin.auth.admin.createUser({
        email: parentEmail,
        password: temporaryPassword,
        email_confirm: true,
        user_metadata: { full_name: parentFullName, role: 'parent' },
      });

    if (createUserError || !createdUser.user) {
      return { error: createUserError?.message ?? 'Unable to create the parent account.' };
    }

    createdParentId = createdUser.user.id;
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({
        role: 'parent',
        full_name: parentFullName,
        phone: parentPhone,
        email: parentEmail,
        updated_at: new Date().toISOString(),
      })
      .eq('id', createdParentId)
      .select('id')
      .maybeSingle();

    if (profileError || !profile) {
      const cleanup = await supabaseAdmin.auth.admin.deleteUser(createdParentId);
      if (cleanup.error) {
        console.error('Failed to clean up parent auth user after profile update failure:', cleanup.error.message);
      }
      return {
        error: cleanup.error
          ? 'Unable to save the parent profile, and its auth account could not be removed. Contact an administrator.'
          : profileError?.message ?? 'Unable to save the parent profile.',
      };
    }

    parentId = createdParentId;
  } else {
    const resolvedParent = await resolveParentId(auth.supabase, explicitParentId);
    parentId = resolvedParent.id;
    if (!parentId) {
      return {
        error: resolvedParent.error ?? 'Select a valid existing parent account.',
      };
    }
  }

  const cleanupCreatedParent = async () => {
    if (!createdParentId) return null;
    const cleanup = await createAdminClient().auth.admin.deleteUser(createdParentId);
    if (cleanup.error) {
      console.error('Failed to clean up parent auth user after student creation failure:', cleanup.error.message);
      return cleanup.error.message;
    }
    return null;
  };

  // Generate unique institute admission index with collision retry
  for (let attempt = 0; attempt < 5; attempt++) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const admissionNumber = `HDH-${new Date().getFullYear()}-${randomSuffix}`;

    const { data, error } = await auth.supabase
      .from('students')
      .insert({
        admission_number: admissionNumber,
        first_name: firstName,
        last_name: lastName,
        date_of_birth: dateOfBirth,
        gender,
        blood_group: bloodGroup,
        allergies,
        emergency_contact: emergencyContact,
        class_id: classId,
        parent_id: parentId,
        status,
      })
      .select('*, classes:class_id ( name ), parent:parent_id ( full_name, phone, email )')
      .single();

    if (!error) {
      revalidatePath('/admin/students');
      revalidatePath('/admin/classes');
      revalidatePath('/admin/dashboard');
      return {
        success: true,
        student: data as unknown as StudentRecord,
        ...(createdParentId
          ? { credentials: { email: parentEmail, temporaryPassword } }
          : {}),
      };
    }

    if (error.code !== '23505') {
      console.error('Error inserting student:', error.message);
      const cleanupError = await cleanupCreatedParent();
      return {
        error: cleanupError
          ? `${error.message} The parent auth account could not be removed; contact an administrator.`
          : error.message,
      };
    }
  }

  const cleanupError = await cleanupCreatedParent();
  return {
    error: cleanupError
      ? 'Could not generate a unique admission number, and the parent auth account could not be removed. Contact an administrator.'
      : 'Could not generate a unique admission number. Please try again.',
  };
}

// Update an Existing Student Record
export async function updateStudent(id: string, formData: FormData) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  if (!isValidUuid(id)) {
    return { error: 'Invalid student ID.' };
  }

  const firstName = (formData.get('first_name') as string)?.trim();
  const lastName = (formData.get('last_name') as string)?.trim();
  const dateOfBirth = (formData.get('date_of_birth') as string)?.trim();
  const gender = (formData.get('gender') as string)?.trim();
  const emergencyContact = (formData.get('emergency_contact') as string)?.trim();
  const rawClassId = (formData.get('class_id') as string)?.trim();
  const classId = rawClassId ? parseInt(rawClassId, 10) : null;
  const status = (formData.get('status') as string)?.trim() || 'Active';
  const explicitParentId = (formData.get('parent_id') as string)?.trim() || null;

  if (!firstName || !lastName || !dateOfBirth || !gender || !emergencyContact) {
    return { error: 'Please provide all mandatory fields.' };
  }

  if (!VALID_STATUSES.has(status)) {
    return { error: 'Invalid student status.' };
  }

  if (classId !== null && (!Number.isSafeInteger(classId) || classId < 1)) {
    return { error: 'Invalid class selection.' };
  }

  if (classId !== null && status === 'Active') {
    const capacityError = await ensureClassCapacity(auth.supabase, classId, id);
    if (capacityError) {
      return { error: capacityError };
    }
  }

  const updates: Record<string, unknown> = {
    first_name: firstName,
    last_name: lastName,
    date_of_birth: dateOfBirth,
    gender,
    blood_group: (formData.get('blood_group') as string)?.trim() || null,
    allergies: (formData.get('allergies') as string)?.trim() || null,
    emergency_contact: emergencyContact,
    class_id: classId,
    status,
    updated_at: new Date().toISOString(),
  };

  if (formData.has('parent_id')) {
    updates.parent_id = explicitParentId && isValidUuid(explicitParentId) ? explicitParentId : null;
  }

  const { error } = await auth.supabase
    .from('students')
    .update(updates)
    .eq('id', id);

  if (error) {
    console.error('Error updating student:', error.message);
    return { error: error.message };
  }

  revalidatePath('/admin/students');
  revalidatePath(`/admin/students/${id}`);
  revalidatePath('/admin/classes');
  revalidatePath('/admin/dashboard');

  return { success: true };
}

// Delete Student Record
export async function deleteStudent(id: string) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  if (!isValidUuid(id)) {
    return { error: 'Invalid student ID.' };
  }

  const { error } = await auth.supabase
    .from('students')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting student:', error.message);
    return { error: error.message };
  }

  revalidatePath('/admin/students');
  revalidatePath('/admin/classes');
  revalidatePath('/admin/dashboard');

  return { success: true };
}
