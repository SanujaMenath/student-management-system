import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';

const DEFAULT_NEXT_PATH = '/auth/reset-password';
const INVALID_LINK_PATH = '/auth/reset-password?error=invalid_link';

const ALLOWED_OTP_TYPES = new Set<string>([
  'recovery',
  'signup',
  'invite',
  'magiclink',
  'email_change',
  'email',
]);

/**
 * Allows only relative, internal paths so the callback cannot be used for open redirects.
 */
function sanitizeNextPath(next: string | null): string {
  if (
    !next ||
    !next.startsWith('/') ||
    next.startsWith('//') ||
    next.includes('\\')
  ) {
    return DEFAULT_NEXT_PATH;
  }

  try {
    const parsed = new URL(next, 'http://localhost');
    if (parsed.origin !== 'http://localhost') return DEFAULT_NEXT_PATH;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return DEFAULT_NEXT_PATH;
  }
}

export async function GET(request: NextRequest) {
  const nextPath = sanitizeNextPath(request.nextUrl.searchParams.get('next'));
  const response = NextResponse.redirect(new URL(nextPath, request.url));

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          response.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  const code = request.nextUrl.searchParams.get('code');
  const tokenHash = request.nextUrl.searchParams.get('token_hash');
  const rawType = request.nextUrl.searchParams.get('type');
  const type =
    rawType && ALLOWED_OTP_TYPES.has(rawType)
      ? (rawType as EmailOtpType)
      : null;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error('Auth code exchange failed:', error.message);
      return NextResponse.redirect(new URL(INVALID_LINK_PATH, request.url));
    }
    return response;
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (error) {
      console.error('Auth token verification failed:', error.message);
      return NextResponse.redirect(new URL(INVALID_LINK_PATH, request.url));
    }
    return response;
  }

  // No exchange parameters: the reset page verifies the session (including
  // implicit hash-based recovery) and handles invalid/expired links gracefully.
  return response;
}
