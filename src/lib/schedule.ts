/**
 * Pure helper utilities for Staff – Schedule and Parent – Events.
 * Kept free of framework / Supabase imports for direct unit testing.
 */

export const SCHOOL_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
] as const;

export type SchoolWeekday = (typeof SCHOOL_WEEKDAYS)[number];

export interface AssignedClassSchedule {
  id: number;
  name: string;
  room_number: string | null;
  age_group: string | null;
  schedule: string | null;
  capacity: number;
}

export interface TimetableSlot {
  day: SchoolWeekday;
  entries: Array<{
    classId: number;
    className: string;
    timeRange: string;
    room: string;
    ageGroup: string;
  }>;
}

/**
 * Builds a Monday–Friday teaching timetable from the staff member's assigned
 * classes (`public.classes.schedule`). Falls back to the nursery default
 * hours when a class has no schedule text set.
 */
export function buildWeeklyTimetable(
  classes: AssignedClassSchedule[]
): TimetableSlot[] {
  const entries = classes.map((cls) => ({
    classId: cls.id,
    className: cls.name,
    timeRange: cls.schedule?.trim() || '8:00 AM – 12:00 PM',
    room: cls.room_number?.trim() || 'Main Classroom',
    ageGroup: cls.age_group?.trim() || 'Early Years',
  }));

  return SCHOOL_WEEKDAYS.map((day) => ({
    day,
    entries,
  }));
}

export interface EventDateLike {
  event_date: string;
  status: string;
}

/**
 * Splits events into upcoming (event_date >= todayISO, ascending) and
 * past (event_date < todayISO, descending).
 */
export function splitEventsByDate<T extends EventDateLike>(
  events: T[],
  todayISO: string
): { upcoming: T[]; past: T[] } {
  const upcoming: T[] = [];
  const past: T[] = [];

  for (const event of events) {
    if (event.event_date >= todayISO) {
      upcoming.push(event);
    } else {
      past.push(event);
    }
  }

  upcoming.sort((a, b) => a.event_date.localeCompare(b.event_date));
  past.sort((a, b) => b.event_date.localeCompare(a.event_date));

  return { upcoming, past };
}

/** Formats an ISO YYYY-MM-DD event date into a readable label like "22 Mar 2025". */
export function formatEventDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
