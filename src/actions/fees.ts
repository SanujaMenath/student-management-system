'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminContext } from '@/lib/auth/guards';
import { isValidUuid } from '@/lib/supabase/filter-utils';

export interface FeeClassOption {
  id: number;
  name: string;
}

export interface FeeStructureItem {
  id: number;
  name: string;
  class_id: number | null;
  class_name: string | null;
  term: string;
  billing_month: string;
  amount: number;
  due_date: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FeeStructureInput {
  name: string;
  class_id: number | null;
  term: 'Term 1' | 'Term 2' | 'Term 3';
  billing_month: string;
  amount: number;
  due_date: string;
  description?: string | null;
}

export interface FeeLedgerItem {
  id: string;
  invoice_number: string;
  student_id: string;
  student_name: string;
  admission_number: string;
  class_name: string;
  fee_structure_id: number | null;
  term: string;
  billing_month: string;
  amount: number;
  amount_paid: number;
  due_date: string;
  status: string;
  payment_method: string | null;
  reference_no: string | null;
  receipt_number: string | null;
  paid_at: string | null;
  created_at: string;
}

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
  payment_method: string;
  reference_no: string | null;
  paid_at: string;
  notes?: string | null;
}

function generateCode(prefix: string): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${suffix}`;
}

export async function createFeeInvoice(formData: FormData) {
  const auth = await requireAdminContext();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const studentId = (formData.get('student_id') as string)?.trim();
  const term = (formData.get('term') as string)?.trim();
  const billingMonth = (formData.get('billing_month') as string)?.trim();
  const amount = Number(formData.get('amount'));
  const dueDate = (formData.get('due_date') as string)?.trim();
  const notes = (formData.get('notes') as string)?.trim() || null;

  if (!studentId || !isValidUuid(studentId) || !term || !billingMonth || !dueDate) {
    return { error: 'Student, term, billing month, and due date are required.' };
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'Invoice amount must be greater than zero.' };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    return { error: 'Due date must be in YYYY-MM-DD format.' };
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const invoiceNumber = generateCode('INV');

    const { data, error } = await auth.supabase
      .from('fee_invoices')
      .insert({
        invoice_number: invoiceNumber,
        student_id: studentId,
        term,
        billing_month: billingMonth,
        amount,
        amount_paid: 0,
        due_date: dueDate,
        status: 'pending',
        notes,
      })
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
      .single();

    if (!error) {
      revalidatePath('/admin/fees');
      revalidatePath('/admin/dashboard');
      revalidatePath('/payments');
      return { success: true, invoice: data };
    }

    if (error.code !== '23505') {
      return { error: error.message };
    }
  }

  return { error: 'Failed to generate a unique invoice number. Please try again.' };
}

export async function createFeeStructure(input: FeeStructureInput) {
  const auth = await requireAdminContext();
  if ('error' in auth) return { error: auth.error, fieldErrors: undefined };

  const name = input.name?.trim();
  const classId = input.class_id;
  const term = input.term?.trim();
  const billingMonth = input.billing_month?.trim();
  const amount = Number(input.amount);
  const dueDate = input.due_date?.trim();
  const description = input.description?.trim() || null;

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = 'Name is required.';
  if (!term) fieldErrors.term = 'Term is required.';
  if (!billingMonth) fieldErrors.billing_month = 'Billing month is required.';
  if (!Number.isFinite(amount) || amount <= 0) {
    fieldErrors.amount = 'Amount must be greater than zero.';
  }
  if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    fieldErrors.due_date = 'Due date must be in YYYY-MM-DD format.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: 'Please fix the highlighted fields.', fieldErrors };
  }

  const { data, error } = await auth.supabase
    .from('fee_structures')
    .insert({
      name,
      class_id: classId && Number.isFinite(classId) ? classId : null,
      term,
      billing_month: billingMonth,
      amount,
      due_date: dueDate,
      description,
      is_active: true,
    })
    .select(`
      id,
      name,
      class_id,
      term,
      billing_month,
      amount,
      due_date,
      description,
      is_active,
      created_at,
      updated_at,
      classes:class_id ( name )
    `)
    .single();

  if (error) return { error: error.message, fieldErrors: undefined };

  const cls = data.classes as unknown as { name?: string } | null;
  const item: FeeStructureItem = {
    id: data.id,
    name: data.name,
    class_id: data.class_id,
    class_name: cls?.name ?? null,
    term: data.term,
    billing_month: data.billing_month,
    amount: Number(data.amount),
    due_date: data.due_date,
    description: data.description,
    is_active: data.is_active,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };

  revalidatePath('/admin/fees');
  return { success: true, structure: item };
}

export async function updateFeeStructure(id: number, input: FeeStructureInput) {
  const auth = await requireAdminContext();
  if ('error' in auth) return { error: auth.error, fieldErrors: undefined };

  const name = input.name?.trim();
  const classId = input.class_id;
  const term = input.term?.trim();
  const billingMonth = input.billing_month?.trim();
  const amount = Number(input.amount);
  const dueDate = input.due_date?.trim();
  const description = input.description?.trim() || null;

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = 'Name is required.';
  if (!term) fieldErrors.term = 'Term is required.';
  if (!billingMonth) fieldErrors.billing_month = 'Billing month is required.';
  if (!Number.isFinite(amount) || amount <= 0) {
    fieldErrors.amount = 'Amount must be greater than zero.';
  }
  if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    fieldErrors.due_date = 'Due date must be in YYYY-MM-DD format.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: 'Please fix the highlighted fields.', fieldErrors };
  }

  const { data, error } = await auth.supabase
    .from('fee_structures')
    .update({
      name,
      class_id: classId && Number.isFinite(classId) ? classId : null,
      term,
      billing_month: billingMonth,
      amount,
      due_date: dueDate,
      description,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select(`
      id,
      name,
      class_id,
      term,
      billing_month,
      amount,
      due_date,
      description,
      is_active,
      created_at,
      updated_at,
      classes:class_id ( name )
    `)
    .single();

  if (error) return { error: error.message, fieldErrors: undefined };

  const cls = data.classes as unknown as { name?: string } | null;
  const item: FeeStructureItem = {
    id: data.id,
    name: data.name,
    class_id: data.class_id,
    class_name: cls?.name ?? null,
    term: data.term,
    billing_month: data.billing_month,
    amount: Number(data.amount),
    due_date: data.due_date,
    description: data.description,
    is_active: data.is_active,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };

  revalidatePath('/admin/fees');
  return { success: true, structure: item };
}

export async function setFeeStructureActive(id: number, isActive: boolean) {
  const auth = await requireAdminContext();
  if ('error' in auth) return { error: auth.error };

  const { error } = await auth.supabase
    .from('fee_structures')
    .update({
      is_active: isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) return { error: error.message };

  revalidatePath('/admin/fees');
  return { success: true };
}

export async function generateInvoicesFromStructure(structureId: number) {
  const auth = await requireAdminContext();
  if ('error' in auth) return { error: auth.error };

  const { data: structure, error: structError } = await auth.supabase
    .from('fee_structures')
    .select('*')
    .eq('id', structureId)
    .single();

  if (structError || !structure) {
    return { error: 'Fee structure not found.' };
  }

  let studentQuery = auth.supabase
    .from('students')
    .select('id')
    .eq('status', 'Active');

  if (structure.class_id) {
    studentQuery = studentQuery.eq('class_id', structure.class_id);
  }

  const { data: students, error: stuError } = await studentQuery;
  if (stuError) return { error: stuError.message };
  if (!students || students.length === 0) {
    return { error: 'No active students found for this fee structure.' };
  }

  let createdCount = 0;
  let skippedCount = 0;

  for (const student of students) {
    const { error } = await auth.supabase.from('fee_invoices').insert({
      invoice_number: generateCode('INV'),
      student_id: student.id,
      fee_structure_id: structure.id,
      term: structure.term,
      billing_month: structure.billing_month,
      amount: structure.amount,
      amount_paid: 0,
      due_date: structure.due_date,
      status: 'pending',
    });

    if (!error) {
      createdCount += 1;
    } else if (error.code === '23505') {
      skippedCount += 1;
    } else {
      return { error: error.message };
    }
  }

  revalidatePath('/admin/fees');
  revalidatePath('/admin/dashboard');
  revalidatePath('/payments');
  return { success: true, createdCount, skippedCount };
}

export async function recordManualPayment(input: {
  invoice_id: string;
  amount: number;
  payment_method?: string;
  paymentMethod?: string;
  reference_no?: string | null;
  referenceNo?: string | null;
  notes?: string | null;
}) {
  const auth = await requireAdminContext();
  if ('error' in auth) return { error: auth.error, fieldErrors: undefined };

  const invoiceId = input.invoice_id;
  const amount = Number(input.amount);
  const paymentMethod = input.payment_method ?? input.paymentMethod ?? '';
  const referenceNo = input.reference_no ?? input.referenceNo ?? null;

  const fieldErrors: Record<string, string> = {};
  if (!invoiceId || !isValidUuid(invoiceId)) {
    fieldErrors.invoice_id = 'Invalid invoice ID.';
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    fieldErrors.amount = 'Payment amount must be greater than zero.';
  }

  const allowedMethods = ['cash', 'bank_transfer', 'card', 'online_gateway'];
  const normalizedMethod = paymentMethod.trim().toLowerCase();
  if (!allowedMethods.includes(normalizedMethod)) {
    fieldErrors.payment_method = 'Invalid payment method.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: 'Please fix the highlighted fields.', fieldErrors };
  }

  const { data: invoice, error: fetchError } = await auth.supabase
    .from('fee_invoices')
    .select('id, student_id, amount, amount_paid, status')
    .eq('id', invoiceId)
    .single();

  if (fetchError || !invoice) {
    return { error: 'Invoice not found.', fieldErrors: undefined };
  }

  const totalAmount = Number(invoice.amount);
  const alreadyPaid = Number(invoice.amount_paid || 0);
  const outstanding = Math.max(0, totalAmount - alreadyPaid);

  if (amount > outstanding) {
    return {
      error: `Payment exceeds outstanding balance (LKR ${outstanding.toLocaleString()}).`,
      fieldErrors: { amount: `Max allowed is LKR ${outstanding.toLocaleString()}.` },
    };
  }

  const newAmountPaid = alreadyPaid + amount;
  const newStatus = newAmountPaid >= totalAmount ? 'paid' : 'pending';
  const receiptNumber = generateCode('RCP');
  const paidAt = new Date().toISOString();

  const { data: updated, error: updateError } = await auth.supabase
    .from('fee_invoices')
    .update({
      amount_paid: newAmountPaid,
      status: newStatus,
      payment_method: normalizedMethod,
      reference_no: referenceNo?.trim() || null,
      receipt_number: receiptNumber,
      paid_at: paidAt,
      ...(input.notes !== undefined ? { notes: input.notes?.trim() || null } : {}),
    })
    .eq('id', invoiceId)
    .select(`
      id,
      invoice_number,
      term,
      billing_month,
      amount,
      amount_paid,
      payment_method,
      reference_no,
      receipt_number,
      paid_at,
      notes,
      student:student_id (
        admission_number,
        first_name,
        last_name,
        classes:class_id ( name )
      )
    `)
    .single();

  if (updateError) return { error: updateError.message, fieldErrors: undefined };

  const { error: ledgerError } = await auth.supabase.from('payments').insert({
    invoice_id: invoiceId,
    student_id: invoice.student_id ?? null,
    amount,
    currency: 'LKR',
    status: 'paid',
    payment_method: normalizedMethod,
    reference_no: referenceNo?.trim() || null,
    receipt_number: receiptNumber,
    paid_at: paidAt,
    notes: input.notes?.trim() || null,
  });

  if (ledgerError) {
    console.error('Failed to record manual payment in payments ledger:', ledgerError.message);
    return {
      error: 'Payment was applied to the invoice but could not be recorded in the payment ledger.',
      fieldErrors: undefined,
    };
  }

  const stu = updated.student as unknown as {
    admission_number?: string;
    first_name?: string;
    last_name?: string;
    classes?: { name?: string } | null;
  } | null;

  const finalReceiptNumber = updated.receipt_number ?? receiptNumber;
  const receipt: PaymentReceiptData = {
    receipt_number: finalReceiptNumber,
    invoice_number: updated.invoice_number,
    student_name: `${stu?.first_name ?? ''} ${stu?.last_name ?? ''}`.trim() || 'Student',
    admission_number: stu?.admission_number ?? '',
    class_name: stu?.classes?.name ?? '',
    term: updated.term,
    billing_month: updated.billing_month,
    amount: Number(updated.amount),
    amount_paid: Number(updated.amount_paid),
    payment_method: updated.payment_method ?? normalizedMethod,
    reference_no: updated.reference_no,
    paid_at: updated.paid_at ?? paidAt,
    notes: updated.notes ?? null,
  };

  revalidatePath('/admin/fees');
  revalidatePath('/admin/dashboard');
  revalidatePath('/payments');
  return { success: true, receipt, receiptNumber: finalReceiptNumber };
}