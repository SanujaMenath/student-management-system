'use server';

import { requireAdminContext } from '@/lib/auth/guards';

export interface DashboardMetrics {
  adminName: string;
  totalStudents: number;
  totalStaff: number;
  activeClasses: number;
  pendingAdmissions: number;
  outstandingFeesLKR: number;
  paidFeesLKR: number;
  feePercentage: number;
  upcomingEventsCount: number;
  classEnrollment: {
    name: string;
    enrolled: number;
    capacity: number;
    percentage: number;
  }[];
  nextEvent: {
    title: string;
    day: string;
    month: string;
    time: string;
    location: string;
  } | null;
  recentActivity: {
    id: string;
    title: string;
    description: string;
    timeAgo: string;
    initials: string;
  }[];
}

function formatRelativeDate(iso: string): string {
  const created = new Date(iso);
  if (Number.isNaN(created.getTime())) return 'Recently';
  const diffDays = Math.floor((Date.now() - created.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return created.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export async function getDashboardData(): Promise<DashboardMetrics> {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return {
      adminName: 'Administrator',
      totalStudents: 0,
      totalStaff: 0,
      activeClasses: 0,
      pendingAdmissions: 0,
      outstandingFeesLKR: 0,
      paidFeesLKR: 0,
      feePercentage: 100,
      upcomingEventsCount: 0,
      classEnrollment: [],
      nextEvent: null,
      recentActivity: [],
    };
  }

  const { supabase, profile } = auth;
  const todayStr = new Date().toISOString().split('T')[0];

  const [
    studentsCountRes,
    staffCountRes,
    classesRes,
    pendingAdmissionsRes,
    invoicesRes,
    upcomingEventsRes,
    recentStudentsRes,
  ] = await Promise.all([
    supabase.from('students').select('*', { count: 'exact', head: true }),
    supabase
      .from('staff')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Active'),
    supabase
      .from('classes')
      .select('id, name, capacity, students ( count )')
      .order('name', { ascending: true }),
    supabase
      .from('admissions')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Pending Review'),
    supabase.from('fee_invoices').select('amount, amount_paid, status'),
    supabase
      .from('events')
      .select('title, event_date, event_time, location', { count: 'exact' })
      .gte('event_date', todayStr)
      .order('event_date', { ascending: true })
      .limit(1),
    supabase
      .from('students')
      .select('id, first_name, last_name, created_at')
      .order('created_at', { ascending: false })
      .limit(4),
  ]);

  let paidTotal = 0;
  let pendingTotal = 0;

  for (const inv of invoicesRes.data ?? []) {
    const amount = Number(inv.amount) || 0;
    const paid = Number(inv.amount_paid) || 0;
    if (inv.status === 'paid') {
      paidTotal += paid > 0 ? paid : amount;
    } else if (inv.status === 'pending') {
      pendingTotal += Math.max(amount - paid, 0);
    }
  }

  const grandTotal = paidTotal + pendingTotal;
  const feePercentage = grandTotal > 0 ? Math.round((paidTotal / grandTotal) * 100) : 100;

  let nextEvent: DashboardMetrics['nextEvent'] = null;
  if (upcomingEventsRes.data && upcomingEventsRes.data.length > 0) {
    const raw = upcomingEventsRes.data[0];
    const eventDate = new Date(`${raw.event_date}T00:00:00Z`);
    nextEvent = {
      title: raw.title,
      day: String(eventDate.getUTCDate()).padStart(2, '0'),
      month: eventDate
        .toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })
        .toUpperCase(),
      time: raw.event_time || '9:00 AM',
      location: raw.location,
    };
  }

  const classesData = (classesRes.data ?? []) as unknown as {
    id: number;
    name: string;
    capacity: number;
    students?: { count: number }[];
  }[];

  const classEnrollment = classesData.map((c) => {
    const enrolled = c.students?.[0]?.count ?? 0;
    const capacity = Number(c.capacity) || 1;
    return {
      name: c.name,
      enrolled,
      capacity,
      percentage: Math.min(100, Math.round((enrolled / capacity) * 100)),
    };
  });

  const recentActivity = (recentStudentsRes.data ?? []).map((s) => ({
    id: s.id,
    title: 'Student enrolled',
    description: `${s.first_name} ${s.last_name}`,
    timeAgo: formatRelativeDate(s.created_at),
    initials: `${s.first_name?.[0] || 'S'}${s.last_name?.[0] || 'T'}`.toUpperCase(),
  }));

  return {
    adminName: profile.full_name?.trim() || 'Administrator',
    totalStudents: studentsCountRes.count ?? 0,
    totalStaff: staffCountRes.count ?? 0,
    activeClasses: classesData.length,
    pendingAdmissions: pendingAdmissionsRes.count ?? 0,
    outstandingFeesLKR: pendingTotal,
    paidFeesLKR: paidTotal,
    feePercentage,
    upcomingEventsCount: upcomingEventsRes.count ?? 0,
    classEnrollment,
    nextEvent,
    recentActivity,
  };
}
