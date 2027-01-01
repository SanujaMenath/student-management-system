'use server';

import { getAuthenticatedStaffContext } from '@/lib/auth/guards';
import { isValidUuid } from '@/lib/supabase/filter-utils';
import type { StudentRecord } from '@/actions/students';

export interface StaffStudentsOverview {
  staffName: string;
  students: StudentRecord[];
  progressByStudent: Record<string, string>;
}

/**
 * Combined loader for Staff Students page: performs one auth/profile/staff/class
 * resolution and loads assigned students plus their latest progress in parallel.
 */
export async function getStaffStudentsOverview(): Promise<StaffStudentsOverview> {
  const context = await getAuthenticatedStaffContext('view students');
  if ('error' in context) {
    throw new Error(context.error);
  }

  const classIds = context.classes.map((item) => item.id);
  if (classIds.length === 0) {
    return {
      staffName: context.staff.full_name || context.profile.full_name || 'Staff Member',
      students: [],
      progressByStudent: {},
    };
  }

  const { data: students, error: studentsError } = await context.supabase
    .from('students')
    .select(`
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
      parent:parent_id ( full_name, phone )
    `)
    .in('class_id', classIds)
    .order('created_at', { ascending: false });

  if (studentsError) {
    throw new Error(studentsError.message);
  }

  const studentRows = (students as unknown as StudentRecord[]) ?? [];
  const studentIds = studentRows.map((s) => s.id);
  const progressByStudent: Record<string, string> = {};

  if (studentIds.length > 0) {
    const { data: progressData, error: progressError } = await context.supabase
      .from('student_progress')
      .select('student_id, progress_level')
      .in('student_id', studentIds)
      .order('recorded_at', { ascending: false });

    if (progressError) {
      throw new Error(progressError.message);
    }

    for (const record of progressData ?? []) {
      if (!(record.student_id in progressByStudent)) {
        progressByStudent[record.student_id] = record.progress_level;
      }
    }
  }

  return {
    staffName: context.staff.full_name || context.profile.full_name || 'Staff Member',
    students: studentRows,
    progressByStudent,
  };
}

export async function getStaffStudents(): Promise<StudentRecord[]> {
  const overview = await getStaffStudentsOverview();
  return overview.students;
}

export async function getStaffName(): Promise<string> {
  const context = await getAuthenticatedStaffContext('access the staff portal');
  if ('error' in context) {
    throw new Error(context.error);
  }
  return context.staff.full_name || context.profile.full_name || 'Staff Member';
}

export async function saveStudentProgress(input: {
  studentId: string;
  learningArea: string;
  progressLevel: string;
  teacherNote: string;
}): Promise<void> {
  const context = await getAuthenticatedStaffContext('record student progress');
  if ('error' in context) {
    throw new Error(context.error);
  }

  const validLearningAreas = [
    'Language and literacy',
    'Numeracy',
    'Creative activities',
    'Social development',
    'Physical development',
  ];

  const validProgressLevels = [
    'Excellent progress',
    'Developing well',
    'Needs reading support',
  ];

  if (
    !input.studentId ||
    !isValidUuid(input.studentId) ||
    !validLearningAreas.includes(input.learningArea) ||
    !validProgressLevels.includes(input.progressLevel)
  ) {
    throw new Error('Invalid progress information.');
  }

  const assignedClassIds = context.classes.map((c) => c.id);
  if (assignedClassIds.length === 0) {
    throw new Error('You are not assigned to any classes.');
  }

  const { data: student, error: studentError } = await context.supabase
    .from('students')
    .select('id, class_id')
    .eq('id', input.studentId)
    .maybeSingle();

  if (studentError || !student?.class_id) {
    throw new Error('Student not found.');
  }

  if (!assignedClassIds.includes(student.class_id)) {
    throw new Error('You are not assigned to this student.');
  }

  const { error: insertError } = await context.supabase
    .from('student_progress')
    .insert({
      student_id: input.studentId,
      staff_id: context.user.id,
      learning_area: input.learningArea,
      progress_level: input.progressLevel,
      teacher_note: input.teacherNote.trim() || null,
    });

  if (insertError) {
    throw new Error(insertError.message);
  }
}

export async function getStaffStudentProgress(): Promise<
  { student_id: string; progress_level: string }[]
> {
  const overview = await getStaffStudentsOverview();
  return Object.entries(overview.progressByStudent).map(
    ([student_id, progress_level]) => ({
      student_id,
      progress_level,
    })
  );
}
