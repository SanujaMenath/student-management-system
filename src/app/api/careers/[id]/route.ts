import { NextRequest, NextResponse } from 'next/server';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';
import { requireAdminContext } from '@/lib/auth/guards';
import { isValidUuid } from '@/lib/supabase/filter-utils';

const ALLOWED_STATUSES = new Set([
  'Pending Review',
  'In Review',
  'Interview Scheduled',
  'Approved',
  'Rejected',
]);

function getAdminClient() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Invalid application ID' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  const status =
    typeof body === 'object' && body !== null && 'status' in body
      ? (body as { status?: unknown }).status
      : undefined;

  if (typeof status !== 'string' || !ALLOWED_STATUSES.has(status)) {
    return NextResponse.json({ error: 'Invalid application status' }, { status: 400 });
  }

  const admin = getAdminClient();
  const { data, error } = await admin
    .from('career_applications')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    console.error('Career application status update failed:', error);
    return NextResponse.json({ error: 'Unable to update application status' }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, application: data });
}
