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

const attendanceInputSchema = attendanceKeySchema.extend({
  status: z.enum(["present", "absent", "late"]),
  revision: z.number().int().positive().nullable(),
});

function getInstituteToday(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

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

export async function saveStudentAttendance(input: {
  studentId: string;
  attendanceDate: string;
  status: AttendanceStatus;
  revision: number | null;
}): Promise<AttendanceResult<AttendanceRecord>> {
  const parsed = attendanceInputSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: "Invalid attendance information." };
  }

  const { studentId, attendanceDate, status, revision } = parsed.data;

  if (attendanceDate > getInstituteToday()) {
    return {
      success: false,
      error: "Attendance cannot be recorded for a future date.",
    };
  }

  const context = await getAuthorizedStudent(studentId);

  if ("error" in context) {
    return { success: false, error: context.error };
  }

  if (revision === null) {
    const { data, error } = await context.supabase
      .from("student_attendance")
      .insert({
        student_id: studentId,
        attendance_date: attendanceDate,
        status,
        recorded_by: context.user.id,
      })
      .select("student_id, attendance_date, status, revision")
      .single();

    if (error?.code === "23505") {
      return {
        success: false,
        error: "Attendance already exists. Reload before updating.",
      };
    }

    if (error || !data) {
      return {
        success: false,
        error: "Unable to record attendance.",
      };
    }

    return {
      success: true,
      data: data as AttendanceRecord,
    };
  }

  const { data, error } = await context.supabase
    .from("student_attendance")
    .update({
      status,
      recorded_by: context.user.id,
    })
    .eq("student_id", studentId)
    .eq("attendance_date", attendanceDate)
    .eq("revision", revision)
    .select("student_id, attendance_date, status, revision")
    .maybeSingle();

  if (error) {
    return {
      success: false,
      error: "Unable to update attendance.",
    };
  }

  if (!data) {
    return {
      success: false,
      error: "Attendance has changed. Reload before updating.",
    };
  }

  return {
    success: true,
    data: data as AttendanceRecord,
  };
}

export async function getStaffAttendanceRates(): Promise<
  AttendanceResult<Record<string, number>>
> {
  const context = await getAuthenticatedStaffContext(
    "view student attendance rates"
  );

  if ("error" in context) {
    return { success: false, error: context.error };
  }

  const { data, error } = await context.supabase.rpc(
    "get_staff_student_attendance_rates"
  );

  if (error) {
    return {
      success: false,
      error: "Unable to retrieve attendance rates.",
    };
  }

  const rates: Record<string, number> = {};

  const rows = (data ?? []) as {
    student_id: string;
    attendance_rate: number;
  }[];

  for (const row of rows) {
    rates[row.student_id] = row.attendance_rate;
  }

  return { success: true, data: rates };
}