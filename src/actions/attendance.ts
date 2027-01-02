"use server";

import { z } from "zod";
import { getAuthenticatedStaffContext } from "@/lib/auth/guards";

export type AttendanceStatus = "present" | "absent" | "late";

export interface AttendanceRecord {
  student_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  revision: number;
}

type AttendanceResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

const attendanceKeySchema = z.object({
  studentId: z.string().uuid(),
  attendanceDate: z.iso.date(),
});

async function getAuthorizedStudent(studentId: string) {
  const context = await getAuthenticatedStaffContext(
    "manage student attendance"
  );

  if ("error" in context) {
    return { error: context.error };
  }

  const classIds = context.classes.map((item) => item.id);

  if (classIds.length === 0) {
    return { error: "You are not assigned to any classes." };
  }

  const { data: student, error } = await context.supabase
    .from("students")
    .select("id")
    .eq("id", studentId)
    .in("class_id", classIds)
    .maybeSingle();

  if (error || !student) {
    return { error: "You are not assigned to this student." };
  }

  return context;
}

export async function getStudentAttendance(
  studentId: string,
  attendanceDate: string
): Promise<AttendanceResult<AttendanceRecord | null>> {
  const parsed = attendanceKeySchema.safeParse({
    studentId,
    attendanceDate,
  });

  if (!parsed.success) {
    return { success: false, error: "Invalid attendance information." };
  }

  const context = await getAuthorizedStudent(studentId);

  if ("error" in context) {
    return { success: false, error: context.error };
  }

  const { data, error } = await context.supabase
    .from("student_attendance")
    .select("student_id, attendance_date, status, revision")
    .eq("student_id", studentId)
    .eq("attendance_date", attendanceDate)
    .maybeSingle();

  if (error) {
    return { success: false, error: "Unable to retrieve attendance." };
  }

  return {
    success: true,
    data: data as AttendanceRecord | null,
  };
}
