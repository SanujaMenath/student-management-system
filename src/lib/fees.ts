/**
 * Pure helper utilities for Admin – Fee Management.
 * Kept free of framework / Supabase imports so they can be unit tested directly.
 */

export type InvoiceStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type InvoiceDisplayStatus = InvoiceStatus | 'overdue';

export interface InvoiceLike {
  status: InvoiceStatus;
  due_date: string;
  amount: number | string;
  amount_paid?: number | string | null;
}

/** Returns a local YYYY-MM-DD string for the given date (defaults to now). */
export function toISODate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** An invoice is overdue when it is still pending and its due date has passed. */
export function isInvoiceOverdue(invoice: Pick<InvoiceLike, 'status' | 'due_date'>, todayISO: string): boolean {
  return invoice.status === 'pending' && invoice.due_date < todayISO;
}

export function getInvoiceDisplayStatus(
  invoice: Pick<InvoiceLike, 'status' | 'due_date'>,
  todayISO: string
): InvoiceDisplayStatus {
  return isInvoiceOverdue(invoice, todayISO) ? 'overdue' : invoice.status;
}

export interface InvoiceSummary {
  collected: number;
  pending: number;
  overdue: number;
  overdueCount: number;
  unpaidCount: number;
}

/** Aggregates ledger totals for the metric cards. */
export function summarizeInvoices(invoices: InvoiceLike[], todayISO: string): InvoiceSummary {
  return invoices.reduce<InvoiceSummary>(
    (acc, invoice) => {
      const amount = Number(invoice.amount) || 0;
      if (invoice.status === 'paid') {
        acc.collected += Number(invoice.amount_paid ?? amount) || 0;
      } else if (invoice.status === 'pending') {
        acc.pending += amount;
        acc.unpaidCount += 1;
        if (isInvoiceOverdue(invoice, todayISO)) {
          acc.overdue += amount;
          acc.overdueCount += 1;
        }
      }
      return acc;
    },
    { collected: 0, pending: 0, overdue: 0, overdueCount: 0, unpaidCount: 0 }
  );
}

/** Receipt numbers look like RCP-20271215-1A2B3C (date + invoice id prefix). */
export function buildReceiptNumber(invoiceId: string, paidAt: Date = new Date()): string {
  const datePart = toISODate(paidAt).replace(/-/g, '');
  const idPart = invoiceId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
  return `RCP-${datePart}-${idPart}`;
}

/** Invoice numbers generated from a fee structure: INV-FS12-HDH-2026-001. */
export function buildStructureInvoiceNumber(structureId: number, admissionNumber: string): string {
  const cleanAdmission = admissionNumber.trim().toUpperCase().replace(/\s+/g, '-');
  return `INV-FS${structureId}-${cleanAdmission}`;
}

/** Formats an amount as "LKR 12,500" (matching the existing ledger display). */
export function formatLKR(amount: number | string | null | undefined): string {
  const value = Number(amount) || 0;
  return `LKR ${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

const METHOD_LABELS: Record<string, string> = {
  card: 'Card',
  bank_transfer: 'Bank transfer',
  cash: 'Cash',
  online_gateway: 'Online gateway',
};

export function formatPaymentMethod(method: string | null | undefined): string {
  if (!method) return '—';
  return METHOD_LABELS[method] ?? method;
}
