import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReceiptNumber,
  buildStructureInvoiceNumber,
  formatLKR,
  formatPaymentMethod,
  getInvoiceDisplayStatus,
  isInvoiceOverdue,
  summarizeInvoices,
  toISODate,
} from '../fees.ts';
import { feeStructureSchema, recordPaymentSchema } from '../validations/fees.ts';

describe('Fee helpers', () => {
  it('detects overdue invoices only when pending and past due date', () => {
    const today = '2026-04-10';
    assert.equal(isInvoiceOverdue({ status: 'pending', due_date: '2026-04-09' }, today), true);
    assert.equal(isInvoiceOverdue({ status: 'pending', due_date: '2026-04-10' }, today), false);
    assert.equal(isInvoiceOverdue({ status: 'paid', due_date: '2026-04-01' }, today), false);
    assert.equal(getInvoiceDisplayStatus({ status: 'pending', due_date: '2026-04-01' }, today), 'overdue');
    assert.equal(getInvoiceDisplayStatus({ status: 'paid', due_date: '2026-04-01' }, today), 'paid');
  });

  it('aggregates collected, unpaid, and overdue invoice metrics accurately', () => {
    const summary = summarizeInvoices(
      [
        { status: 'paid', due_date: '2026-03-01', amount: 15000, amount_paid: 15000 },
        { status: 'pending', due_date: '2026-03-15', amount: 12000, amount_paid: 0 },
        { status: 'pending', due_date: '2026-04-20', amount: 10000, amount_paid: 0 },
      ],
      '2026-04-10'
    );

    assert.deepEqual(summary, {
      collected: 15000,
      pending: 22000,
      overdue: 12000,
      overdueCount: 1,
      unpaidCount: 2,
    });
  });

  it('formats receipt numbers, structure invoice numbers, currency, and payment methods', () => {
    const receipt = buildReceiptNumber('a1b2c3d4-1111-2222-3333-444455556666', new Date(2026, 3, 15));
    assert.equal(receipt, 'RCP-20260415-A1B2C3');
    assert.equal(buildStructureInvoiceNumber(7, ' hdh-2026-001 '), 'INV-FS7-HDH-2026-001');
    assert.equal(formatLKR(15000), 'LKR 15,000');
    assert.equal(formatPaymentMethod('bank_transfer'), 'Bank transfer');
    assert.equal(formatPaymentMethod(null), '—');
    assert.equal(toISODate(new Date(2026, 0, 5)), '2026-01-05');
  });
});

describe('Fee Zod validations', () => {
  it('accepts valid fee structures and rejects invalid amounts or dates', () => {
    const valid = feeStructureSchema.safeParse({
      name: 'Term 2 Tuition',
      class_id: 2,
      term: 'Term 2',
      billing_month: 'May 2026',
      amount: 15000,
      due_date: '2026-05-15',
      description: 'Includes art materials',
    });
    assert.equal(valid.success, true);

    const invalid = feeStructureSchema.safeParse({
      name: 'No',
      class_id: null,
      term: 'Term 2',
      billing_month: 'May 2026',
      amount: -100,
      due_date: '15-05-2026',
    });
    assert.equal(invalid.success, false);
  });

  it('validates manual payment inputs', () => {
    const valid = recordPaymentSchema.safeParse({
      invoice_id: 'a1b2c3d4-1111-4222-8333-444455556666',
      amount: 15000,
      payment_method: 'cash',
      reference_no: 'CASH-01',
    });
    assert.equal(valid.success, true);

    const badMethod = recordPaymentSchema.safeParse({
      invoice_id: 'a1b2c3d4-1111-4222-8333-444455556666',
      amount: 15000,
      payment_method: 'crypto',
    });
    assert.equal(badMethod.success, false);
  });
});
