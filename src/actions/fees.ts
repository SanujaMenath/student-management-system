'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  feeStructureSchema,
  recordPaymentSchema,
  toFieldErrors,
  type FeeStructureInput,
  type RecordPaymentInput,
} from '@/lib/validations/fees';
import { buildReceiptNumber, buildStructureInvoiceNumber } from '@/lib/fees';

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

export interface FeeLedgerItem {
  id: string;
  invoice_number: string;
  student_id: string;
  term: string;
  billing_month: string;
  amount: number;
  amount_paid: number;
  due_date: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method: 'card' | 'bank_transfer' | 'cash' | 'online_gateway' | null;
  reference_no: string | null;
  receipt_number: string | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  student_name: string;
  admission_number: string;
  class_name: string;
}

interface RawLedgerRow {
  id: string;
  invoice_number: string;
  student_id: string;
  term: string;
  billing_month: string;
  amount: number | string;
  amount_paid: number | string | null;
  due_date: string;
  status: FeeLedgerItem['status'];
  payment_method: FeeLedgerItem['payment_method'];
  reference_no: string | null;
  receipt_number?: string | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  student?: RawLedgerStudent | RawLedgerStudent[] | null;
}

interface RawLedgerStudent {
  admission_number: string;
  first_name: string;
  last_name: string;
  classes?: { name: string } | { name: string }[] | null;
}

const FEES_PATH = '/admin/fees';

const LEDGER_SELECT = `
  id,
  invoice_number,
  student_id,
  term,
  billing_month,
  amount,
  amount_paid,
  due_date,
  status,
  payment_method,
  reference_no,
  receipt_number,
  paid_at,
  notes,
  created_at,
  student:student_id (
    admission_number,
    first_name,
    last_name,
    classes:class_id ( name )
  )
`;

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

function mapLedgerRow(row: RawLedgerRow): FeeLedgerItem {
  const student = pickJoined(row.student);
  const studentClass = pickJoined(student?.classes);
  return {
    id: row.id,
    invoice_number: row.invoice_number,
    student_id: row.student_id,
    term: row.term,
    billing_month: row.billing_month,
    amount: Number(row.amount),
    amount_paid: Number(row.amount_paid ?? 0),
    due_date: row.due_date,
    status: row.status,
    payment_method: row.payment_method,
    reference_no: row.reference_no,
    receipt_number: row.receipt_number ?? null,
    paid_at: row.paid_at,
    notes: row.notes,
    created_at: row.created_at,
    student_name: student ? `${student.first_name} ${student.last_name}` : 'Unknown student',
    admission_number: student?.admission_number ?? '—',
    class_name: studentClass?.name ?? 'Unassigned',
  };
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

// ------------------------------------------------------------------------------
// Invoices, Generation & Manual Payment Recording
// ------------------------------------------------------------------------------

export async function getFeeLedger(): Promise<{
  success: boolean;
  invoices: FeeLedgerItem[];
  error?: string;
}> {
  const context = await requireAdmin();
  if ('error' in context) {
    return { success: false, invoices: [], error: context.error };
  }

  const { data, error } = await context.supabase
    .from('fee_invoices')
    .select(LEDGER_SELECT)
    .order('created_at', { ascending: false });

  if (error) {
    return { success: false, invoices: [], error: `Failed to load invoices: ${error.message}` };
  }

  const rows = (data ?? []) as unknown as RawLedgerRow[];
  return { success: true, invoices: rows.map(mapLedgerRow) };
}

export async function generateInvoicesFromStructure(structureId: number): Promise<{
  success: boolean;
  createdCount?: number;
  skippedCount?: number;
  error?: string;
}> {
  const context = await requireAdmin();
  if ('error' in context) return { success: false, error: context.error };

  if (!Number.isInteger(structureId) || structureId <= 0) {
    return { success: false, error: 'Invalid fee structure.' };
  }

  const { data: structure, error: structureError } = await context.supabase
    .from('fee_structures')
    .select('id, class_id, term, billing_month, amount, due_date, is_active')
    .eq('id', structureId)
    .single();

  if (structureError || !structure) {
    return { success: false, error: 'Fee structure not found.' };
  }

  if (!structure.is_active) {
    return { success: false, error: 'Cannot generate invoices for an inactive fee structure.' };
  }

  let studentsQuery = context.supabase
    .from('students')
    .select('id, admission_number')
    .eq('status', 'Active');

  if (structure.class_id !== null) {
    studentsQuery = studentsQuery.eq('class_id', structure.class_id);
  }

  const { data: students, error: studentsError } = await studentsQuery;
  if (studentsError) {
    return { success: false, error: `Failed to load students: ${studentsError.message}` };
  }

  if (!students || students.length === 0) {
    return { success: false, error: 'No active students found for this fee structure.' };
  }

  const { data: existing, error: existingError } = await context.supabase
    .from('fee_invoices')
    .select('student_id')
    .eq('fee_structure_id', structure.id);

  if (existingError) {
    return { success: false, error: `Failed to check existing invoices: ${existingError.message}` };
  }

  const existingStudentIds = new Set((existing ?? []).map((row) => row.student_id));
  const pendingStudents = students.filter((s) => !existingStudentIds.has(s.id));

  if (pendingStudents.length === 0) {
    return {
      success: true,
      createdCount: 0,
      skippedCount: students.length,
    };
  }

  const rowsToInsert = pendingStudents.map((student) => ({
    invoice_number: buildStructureInvoiceNumber(structure.id, student.admission_number),
    student_id: student.id,
    fee_structure_id: structure.id,
    term: structure.term,
    billing_month: structure.billing_month,
    amount: structure.amount,
    amount_paid: 0,
    due_date: structure.due_date,
    status: 'pending' as const,
  }));

  const { error: insertError } = await context.supabase
    .from('fee_invoices')
    .insert(rowsToInsert);

  if (insertError) {
    return { success: false, error: `Failed to generate invoices: ${insertError.message}` };
  }

  revalidatePath(FEES_PATH);
  revalidatePath('/admin/dashboard');

  return {
    success: true,
    createdCount: rowsToInsert.length,
    skippedCount: students.length - rowsToInsert.length,
  };
}

export async function recordManualPayment(input: RecordPaymentInput): Promise<{
  success: boolean;
  receiptNumber?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}> {
  const context = await requireAdmin();
  if ('error' in context) return { success: false, error: context.error };

  const parsed = recordPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: 'Please correct the highlighted fields.',
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const { data: invoice, error: invoiceError } = await context.supabase
    .from('fee_invoices')
    .select('id, status, amount')
    .eq('id', parsed.data.invoice_id)
    .single();

  if (invoiceError || !invoice) {
    return { success: false, error: 'Invoice not found.' };
  }

  if (invoice.status === 'paid') {
    return { success: false, error: 'This invoice has already been marked as paid.' };
  }

  const now = new Date();
  const receiptNumber = buildReceiptNumber(invoice.id, now);
  const nowISO = now.toISOString();

  const { error: updateError } = await context.supabase
    .from('fee_invoices')
    .update({
      status: 'paid',
      amount_paid: parsed.data.amount,
      payment_method: parsed.data.payment_method,
      reference_no: parsed.data.reference_no,
      notes: parsed.data.notes,
      receipt_number: receiptNumber,
      paid_at: nowISO,
      updated_at: nowISO,
    })
    .eq('id', invoice.id);

  if (updateError) {
    return { success: false, error: `Failed to record payment: ${updateError.message}` };
  }

  revalidatePath(FEES_PATH);
  revalidatePath('/admin/dashboard');

  return { success: true, receiptNumber };
}

// ------------------------------------------------------------------------------
// Payment History & Receipts
// ------------------------------------------------------------------------------

export interface PaymentReceiptData {
  receipt_number: string;
  invoice_number: string;
  student_name: string;
  admission_number: string;
  class_name: string;
  term: string;
  billing_month: string;
  amount: number;
  amount_paid: number;
  payment_method: FeeLedgerItem['payment_method'];
  reference_no: string | null;
  paid_at: string;
  notes: string | null;
}

export async function getPaymentHistory(): Promise<{
  success: boolean;
  payments: FeeLedgerItem[];
  error?: string;
}> {
  const context = await requireAdmin();
  if ('error' in context) {
    return { success: false, payments: [], error: context.error };
  }

  const { data, error } = await context.supabase
    .from('fee_invoices')
    .select(LEDGER_SELECT)
    .eq('status', 'paid')
    .order('paid_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) {
    return {
      success: false,
      payments: [],
      error: `Failed to load payment history: ${error.message}`,
    };
  }

  const rows = (data ?? []) as unknown as RawLedgerRow[];
  return { success: true, payments: rows.map(mapLedgerRow) };
}

export async function getPaymentReceipt(invoiceId: string): Promise<{
  success: boolean;
  receipt?: PaymentReceiptData;
  error?: string;
}> {
  const context = await requireAdmin();
  if ('error' in context) return { success: false, error: context.error };

  const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
  if (!uuidRegex.test(invoiceId)) {
    return { success: false, error: 'Invalid invoice reference.' };
  }

  const { data, error } = await context.supabase
    .from('fee_invoices')
    .select(LEDGER_SELECT)
    .eq('id', invoiceId)
    .single();

  if (error || !data) {
    return { success: false, error: 'Invoice not found.' };
  }

  const item = mapLedgerRow(data as unknown as RawLedgerRow);
  if (item.status !== 'paid') {
    return { success: false, error: 'A receipt is only available for paid invoices.' };
  }

  const paidAt = item.paid_at ?? item.created_at;
  const receiptNumber =
    item.receipt_number ?? buildReceiptNumber(item.id, new Date(paidAt));

  return {
    success: true,
    receipt: {
      receipt_number: receiptNumber,
      invoice_number: item.invoice_number,
      student_name: item.student_name,
      admission_number: item.admission_number,
      class_name: item.class_name,
      term: item.term,
      billing_month: item.billing_month,
      amount: item.amount,
      amount_paid: item.amount_paid || item.amount,
      payment_method: item.payment_method,
      reference_no: item.reference_no,
      paid_at: paidAt,
      notes: item.notes,
    },
  };
}
