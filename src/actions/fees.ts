'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  feeStructureSchema,
  toFieldErrors,
  type FeeStructureInput,
} from '@/lib/validations/fees';

// ==============================================================================
// Admin – Fee Management (Member 3)
// Fee structures, invoice generation, manual payment recording,
// payment history and receipts. Public portal payments live in payments.ts.
// ==============================================================================

export interface FeeActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export interface FeeClassOption {
  id: number;
  name: string;
}

export interface FeeStructureItem {
  id: number;
  name: string;
  class_id: number | null;
  term: string;
  billing_month: string;
  amount: number;
  due_date: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  class_name: string;
}

interface RawFeeStructureRow {
  id: number;
  name: string;
  class_id: number | null;
  term: string;
  billing_month: string;
  amount: number | string;
  due_date: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  classes?: { name: string } | { name: string }[] | null;
}

const FEES_PATH = '/admin/fees';

function pickJoined<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

/**
 * Resolves the authenticated admin. All fee management actions are admin-only;
 * RLS on fee_structures / fee_invoices enforces the same rule in the database.
 */
async function requireAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: 'Authentication required. Please log in to continue.' } as const;
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    return { error: 'User profile not found.' } as const;
  }

  if (profile.role !== 'admin') {
    return { error: 'Access denied. Only administrators can manage fees.' } as const;
  }

  return { supabase, user } as const;
}

function mapStructure(row: RawFeeStructureRow): FeeStructureItem {
  const joinedClass = pickJoined(row.classes);
  return {
    id: row.id,
    name: row.name,
    class_id: row.class_id,
    term: row.term,
    billing_month: row.billing_month,
    amount: Number(row.amount),
    due_date: row.due_date,
    description: row.description,
    is_active: row.is_active,
    created_at: row.created_at,
    class_name: row.class_id ? joinedClass?.name ?? 'Unknown class' : 'All classes',
  };
}

// ------------------------------------------------------------------------------
// Fee Structures
// ------------------------------------------------------------------------------

export async function getFeeClassOptions(): Promise<FeeClassOption[]> {
  const context = await requireAdmin();
  if ('error' in context) return [];

  const { data, error } = await context.supabase
    .from('classes')
    .select('id, name')
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching classes for fees:', error.message);
    return [];
  }

  return (data ?? []) as FeeClassOption[];
}

export async function getFeeStructures(): Promise<{
  success: boolean;
  structures: FeeStructureItem[];
  error?: string;
}> {
  const context = await requireAdmin();
  if ('error' in context) {
    return { success: false, structures: [], error: context.error };
  }

  const { data, error } = await context.supabase
    .from('fee_structures')
    .select(
      'id, name, class_id, term, billing_month, amount, due_date, description, is_active, created_at, classes:class_id ( name )'
    )
    .order('is_active', { ascending: false })
    .order('due_date', { ascending: true });

  if (error) {
    if (error.code === '42P01') {
      return {
        success: false,
        structures: [],
        error: 'Fee structures table is missing. Please apply migration 013_fee_structures.sql.',
      };
    }
    return { success: false, structures: [], error: `Failed to load fee structures: ${error.message}` };
  }

  const rows = (data ?? []) as unknown as RawFeeStructureRow[];
  return { success: true, structures: rows.map(mapStructure) };
}

export async function createFeeStructure(input: FeeStructureInput): Promise<FeeActionResult> {
  const context = await requireAdmin();
  if ('error' in context) return { success: false, error: context.error };

  const parsed = feeStructureSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: 'Please correct the highlighted fields.',
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const { error } = await context.supabase.from('fee_structures').insert({
    ...parsed.data,
    is_active: true,
  });

  if (error) {
    return { success: false, error: `Failed to create fee structure: ${error.message}` };
  }

  revalidatePath(FEES_PATH);
  return { success: true };
}

export async function updateFeeStructure(
  id: number,
  input: FeeStructureInput
): Promise<FeeActionResult> {
  const context = await requireAdmin();
  if ('error' in context) return { success: false, error: context.error };

  if (!Number.isInteger(id) || id <= 0) {
    return { success: false, error: 'Invalid fee structure.' };
  }

  const parsed = feeStructureSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: 'Please correct the highlighted fields.',
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const { error } = await context.supabase
    .from('fee_structures')
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    return { success: false, error: `Failed to update fee structure: ${error.message}` };
  }

  revalidatePath(FEES_PATH);
  return { success: true };
}

export async function setFeeStructureActive(
  id: number,
  isActive: boolean
): Promise<FeeActionResult> {
  const context = await requireAdmin();
  if ('error' in context) return { success: false, error: context.error };

  if (!Number.isInteger(id) || id <= 0) {
    return { success: false, error: 'Invalid fee structure.' };
  }

  const { error } = await context.supabase
    .from('fee_structures')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    return { success: false, error: `Failed to update fee structure: ${error.message}` };
  }

  revalidatePath(FEES_PATH);
  return { success: true };
}
