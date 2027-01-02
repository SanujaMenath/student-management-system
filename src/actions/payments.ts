'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { requireAdminContext } from '@/lib/auth/guards';
import { isValidUuid } from '@/lib/supabase/filter-utils';

export interface FeeInvoiceItem {
  id: string;
  invoice_number: string;
  student_id: string;
  term: string;
  billing_month: string;
  amount: number;
  amount_paid: number;
  due_date: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method?: 'card' | 'bank_transfer' | 'cash' | 'online_gateway' | null;
  reference_no?: string | null;
  paid_at?: string | null;
  created_at: string;
  student?: {
    admission_number: string;
    first_name: string;
    last_name: string;
    classes?: { name: string } | null;
  } | null;
}

// Fetch Invoices for Admin Table
export async function getInvoices(statusFilter?: string) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return [];
  }
  const { supabase } = auth;

  let query = supabase
    .from('fee_invoices')
    .select(`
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
      paid_at,
      created_at,
      student:student_id (
        admission_number,
        first_name,
        last_name,
        classes:class_id ( name )
      )
    `)
    .order('created_at', { ascending: false });

  if (statusFilter && statusFilter !== 'All') {
    query = query.eq('status', statusFilter.toLowerCase());
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching invoices:', error.message);
    return [];
  }

  return (data as unknown as FeeInvoiceItem[]) ?? [];
}

export interface InvoiceLookupStudent {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  classes?: { name: string } | null;
}

export interface InvoiceLookupInvoice {
  id: string;
  invoice_number: string;
  term: string;
  billing_month: string;
  amount: number;
  due_date: string;
  status: string;
}

export interface InvoiceLookupResponse {
  student?: InvoiceLookupStudent;
  invoice?: InvoiceLookupInvoice;
  error?: string;
}

// Lookup Pending Invoice by Admission Number (Public Payment Portal)
export async function lookupStudentInvoice(
  admissionNumber: string
): Promise<InvoiceLookupResponse> {
  const cleanIndex = admissionNumber.trim().toUpperCase();
  if (!cleanIndex || cleanIndex.length > 32) {
    return { error: 'Please enter a valid admission number.' };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc('get_student_invoice_lookup', {
    p_admission_number: cleanIndex,
  });

  if (error || !data || !data.student) {
    return { error: 'No student found with admission index: ' + cleanIndex };
  }

  if (!data.invoice) {
    return { error: 'No outstanding pending fee found for this student.' };
  }

  return {
    student: data.student,
    invoice: data.invoice,
  };
}

// Record Manual / Admin-Verified Payment Settlement
export async function processPortalPayment(params: {
  invoiceId: string;
  amount: number;
  paymentMethod: 'card' | 'online_gateway' | 'bank_transfer' | 'cash';
  referenceNo: string;
}) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  if (!isValidUuid(params.invoiceId)) {
    return { error: 'Invalid invoice identifier.' };
  }

  if (!Number.isFinite(params.amount) || params.amount <= 0) {
    return { error: 'Payment amount must be greater than zero.' };
  }

  const referenceNo = params.referenceNo.trim();
  if (!referenceNo) {
    return { error: 'Payment reference number is required.' };
  }

  const { supabase } = auth;
  const paidAt = new Date().toISOString();

  const { data: updated, error } = await supabase
    .from('fee_invoices')
    .update({
      status: 'paid',
      amount_paid: params.amount,
      payment_method: params.paymentMethod,
      reference_no: referenceNo,
      paid_at: paidAt,
      updated_at: paidAt,
    })
    .eq('id', params.invoiceId)
    .eq('status', 'pending')
    .select('id, student_id');

  if (error) {
    return { error: error.message };
  }

  if (!updated || updated.length === 0) {
    return { error: 'Invoice not found or already settled.' };
  }

  const { error: ledgerError } = await supabase.from('payments').insert({
    invoice_id: params.invoiceId,
    student_id: updated[0].student_id ?? null,
    amount: params.amount,
    currency: 'LKR',
    status: 'paid',
    payment_method: params.paymentMethod,
    reference_no: referenceNo,
    paid_at: paidAt,
  });

  if (ledgerError) {
    console.error('Failed to record portal payment in payments ledger:', ledgerError.message);
    return {
      error: 'Payment was applied to the invoice but could not be recorded in the payment ledger.',
    };
  }

  revalidatePath('/admin/fees');
  revalidatePath('/admin/dashboard');
  revalidatePath('/payments');

  return { success: true };
}