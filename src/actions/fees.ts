'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminContext } from '@/lib/auth/guards';
import { isValidUuid } from '@/lib/supabase/filter-utils';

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
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const invoiceNumber = `INV-${new Date().getFullYear()}-${suffix}`;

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
