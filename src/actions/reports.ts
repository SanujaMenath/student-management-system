'use server';

import { createClient } from '@/lib/supabase/server';
import type { ReportResponse } from '@/lib/reports';
import { isAuthorizedReportRole, validateReportRequest } from '@/lib/validations/reports';

export type ReportActionErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'AUTHENTICATION_FAILED'
  | 'ACCESS_CHECK_FAILED'
  | 'FORBIDDEN'
  | 'REPORTS_NOT_READY';

export interface ReportActionError {
  code: ReportActionErrorCode;
  message: string;
}

export type ReportActionResult =
  | { success: true; data: ReportResponse }
  | { success: false; error: ReportActionError };

function failure(code: ReportActionErrorCode, message: string): ReportActionResult {
  return { success: false, error: { code, message } };
}

export async function getReportData(input: unknown): Promise<ReportActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authenticationError,
  } = await supabase.auth.getUser();

  if (authenticationError) {
    console.error('Failed to authenticate report request:', authenticationError.message);
    return failure(
      'AUTHENTICATION_FAILED',
      'Unable to verify your sign-in. Please try again.'
    );
  }

  if (!user) {
    return failure('UNAUTHENTICATED', 'Authentication is required to access reports.');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('Failed to verify report access:', profileError.message);
    return failure('ACCESS_CHECK_FAILED', 'Unable to verify report access.');
  }

  if (!isAuthorizedReportRole(profile?.role)) {
    return failure('FORBIDDEN', 'Administrator access is required to view reports.');
  }

  const validation = validateReportRequest(input);
  if (!validation.success) {
    return failure('INVALID_REQUEST', validation.error);
  }

  return failure('REPORTS_NOT_READY', 'Report data queries have not been implemented yet.');
}
