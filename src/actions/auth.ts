'use server';

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export async function login(formData: FormData) {
  const email = (formData.get('email') as string)?.trim();
  const password = (formData.get('password') as string)?.trim();
  const expectedRole = (formData.get('expectedRole') as string)?.trim().toLowerCase();

  if (!email || !password) {
    return { error: 'Please provide both email and password.' };
  }

  const supabase = await createClient();

  // Authenticate with Supabase Auth
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    return { error: signInError.message };
  }

  // Fetch authenticated user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Authentication failed. Please try again.' };
  }

  // Fetch verified profile role from database
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || !profile?.role) {
    await supabase.auth.signOut();
    return { error: 'User profile not found. Please contact administration.' };
  }

  const actualRole = profile.role.toLowerCase();

  // Verify selected portal tab matches actual role
  if (expectedRole && expectedRole !== actualRole) {
    await supabase.auth.signOut();
    return {
      error: `Access denied. Your account is registered as ${actualRole}, not ${expectedRole}.`,
    };
  }

  // Navigate to appropriate portal
  switch (actualRole) {
    case 'admin':
      redirect('/admin/dashboard');
    case 'staff':
      redirect('/staff/dashboard');
    case 'parent':
      redirect('/parent/dashboard');
    default:
      redirect('/auth/login');
  }
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/auth/login');
}

export interface PortalUserSummary {
  fullName: string;
  email: string;
  phone: string;
  role: string;
  initials: string;
  unreadNotifications: number;
}

export async function getPortalUserSummary(): Promise<PortalUserSummary | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profile }, { count: unreadCount }] = await Promise.all([
    supabase
      .from('profiles')
      .select('full_name, email, phone, role')
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false),
  ]);

  const fullName = profile?.full_name?.trim() || user.email?.split('@')[0] || 'User';
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';

  return {
    fullName,
    email: profile?.email || user.email || '',
    phone: profile?.phone || '',
    role: profile?.role || 'parent',
    initials,
    unreadNotifications: unreadCount ?? 0,
  };
}

export async function updateOwnProfile(input: {
  fullName: string;
  phone: string;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Authentication required.' };
  }

  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  if (!fullName) {
    return { success: false, error: 'Full name is required.' };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: fullName,
      phone: phone || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}