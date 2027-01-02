'use server';

import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/rate-limit';
import {
  forgotPasswordSchema,
  passwordSchema,
  resetPasswordSchema,
} from '@/lib/validations/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { PortalUserSummary } from '@/types/auth';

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

export interface PasswordResetResult {
  success?: boolean;
  error?: string;
  message?: string;
}

const GENERIC_RESET_MESSAGE =
  'If an account exists for that email, a password reset link has been sent.';

 
async function getAppBaseUrl(): Promise<string> {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredUrl) {
    try {
      const parsed = new URL(configuredUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to the request origin.
    }
  }

  const headerStore = await headers();
  const host = headerStore.get('x-forwarded-host') ?? headerStore.get('host');
  const forwardedProto = headerStore.get('x-forwarded-proto');
  const protocol =
    forwardedProto === 'https' ||
    (!forwardedProto && host && !/^(localhost|127\.0\.0\.1)(:|$)/.test(host))
      ? 'https'
      : 'http';

  if (host && /^[a-zA-Z0-9.\-:[\]]+$/.test(host)) {
    return `${protocol}://${host}`;
  }

  return 'http://localhost:3000';
}

export async function requestPasswordReset(
  formData: FormData
): Promise<PasswordResetResult> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get('email'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Enter a valid email address.' };
  }

  const email = parsed.data.email.toLowerCase();
  const rateLimit = checkRateLimit(`password-reset:${email}`, 5, 15 * 60 * 1000);

  // Even when throttled, respond identically to avoid disclosing account existence.
  if (rateLimit.allowed) {
    try {
      const supabase = await createClient();
      const baseUrl = await getAppBaseUrl();
      const redirectTo = new URL('/auth/callback', baseUrl);
      redirectTo.searchParams.set('next', '/auth/reset-password');

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectTo.toString(),
      });

      if (error) {
        console.error('Password reset email request failed:', error.message);
      }
    } catch (error) {
      console.error('Password reset email request failed:', error);
    }
  }

  return { success: true, message: GENERIC_RESET_MESSAGE };
}

export async function resetPassword(
  formData: FormData
): Promise<PasswordResetResult> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid password.' };
  }

  const supabase = await createClient();

  // Supabase recovery links establish a scoped recovery session via /auth/callback.
  const {
    data: { user },
    error: sessionError,
  } = await supabase.auth.getUser();

  if (sessionError || !user) {
    return {
      error: 'Your password reset link is invalid or has expired. Please request a new one.',
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  // Clear the recovery session so the account is accessed with the new password.
  await supabase.auth.signOut();

  return {
    success: true,
    message: 'Your password has been updated. You can now sign in with your new password.',
  };
}

export type { PortalUserSummary } from '@/types/auth';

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

export async function changeOwnPassword(
  password: string
): Promise<{ success: boolean; error?: string }> {
  const parsedPassword = passwordSchema.safeParse(password);
  if (!parsedPassword.success) {
    return {
      success: false,
      error: parsedPassword.error.issues[0]?.message ?? 'Enter a valid password.',
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Authentication required.' };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsedPassword.data,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}