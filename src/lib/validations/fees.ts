import { z } from 'zod';

export const FEE_TERMS = ['Term 1', 'Term 2', 'Term 3'] as const;
export const MANUAL_PAYMENT_METHODS = ['cash', 'bank_transfer'] as const;

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date (YYYY-MM-DD)')
  .refine((value) => !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()), {
    message: 'Enter a valid calendar date',
  });

export const feeStructureSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Fee name must be at least 3 characters')
    .max(120, 'Fee name is too long'),
  class_id: z
    .number()
    .int()
    .positive('Select a valid class')
    .nullable(),
  term: z.enum(FEE_TERMS, { message: 'Select a term' }),
  billing_month: z
    .string()
    .trim()
    .min(3, 'Enter a billing month (e.g. January 2027)')
    .max(40, 'Billing month is too long'),
  amount: z
    .number({ message: 'Enter a valid amount' })
    .positive('Amount must be greater than zero')
    .max(10_000_000, 'Amount is too large'),
  due_date: isoDate,
  description: z
    .string()
    .trim()
    .max(500, 'Description cannot exceed 500 characters')
    .optional()
    .transform((value) => (value ? value : null)),
});

export type FeeStructureInput = z.input<typeof feeStructureSchema>;
export type FeeStructureData = z.output<typeof feeStructureSchema>;

export const recordPaymentSchema = z.object({
  invoice_id: z.string().uuid('Invalid invoice reference'),
  amount: z
    .number({ message: 'Enter a valid amount' })
    .positive('Amount must be greater than zero'),
  payment_method: z.enum(MANUAL_PAYMENT_METHODS, {
    message: 'Select a payment method',
  }),
  reference_no: z
    .string()
    .trim()
    .max(80, 'Reference is too long')
    .optional()
    .transform((value) => (value ? value : null)),
  notes: z
    .string()
    .trim()
    .max(500, 'Notes cannot exceed 500 characters')
    .optional()
    .transform((value) => (value ? value : null)),
});

export type RecordPaymentInput = z.input<typeof recordPaymentSchema>;

/** Flattens Zod issues into a { field: message } map for form display. */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}
