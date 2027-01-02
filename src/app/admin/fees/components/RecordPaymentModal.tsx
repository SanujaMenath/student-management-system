'use client';

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { recordManualPayment, type FeeLedgerItem } from '@/actions/fees';
import { formatLKR } from '@/lib/fees';

interface RecordPaymentModalProps {
  invoice: FeeLedgerItem;
  onClose: () => void;
  onRecorded: (invoiceId: string, receiptNumber: string) => void;
}

export function RecordPaymentModal({
  invoice,
  onClose,
  onRecorded,
}: RecordPaymentModalProps) {
  const [amount, setAmount] = useState(String(invoice.amount));
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_transfer'>('cash');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    const result = await recordManualPayment({
      invoice_id: invoice.id,
      amount: Number(amount),
      payment_method: paymentMethod,
      reference_no: referenceNo,
      notes,
    });

    setSubmitting(false);

    if (!result.success) {
      setError(result.error ?? 'Could not record payment.');
      setFieldErrors(result.fieldErrors ?? {});
      return;
    }

    onRecorded(invoice.id, result.receiptNumber ?? '');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-payment-title"
    >
      <div
        className="absolute inset-0 bg-[#082F27]/50 backdrop-blur-xs"
        onClick={() => !submitting && onClose()}
      />

      <div className="relative w-full max-w-lg rounded-[20px] bg-white border border-[#D8E4DF] shadow-2xl overflow-hidden">
        <div className="px-6 pt-6 pb-4 border-b border-[#D8E4DF] flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-widest uppercase text-[#187055]">
              RECORD PAYMENT
            </p>
            <h3
              id="record-payment-title"
              className="text-2xl font-semibold text-[#082F27] mt-1"
            >
              {invoice.invoice_number}
            </h3>
            <p className="text-[13px] text-[#6B7280] mt-0.5">
              {invoice.student_name} ({invoice.admission_number}) · {invoice.term} ·{' '}
              {invoice.billing_month}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="p-2 rounded-[10px] bg-[#F5F8F7] hover:bg-[#E8F0EC] text-[#374151] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && (
            <div className="rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
              {error}
            </div>
          )}

          <div className="rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF] px-4 py-3 flex items-center justify-between text-[13px]">
            <span className="text-[#6B7280]">Invoice amount due</span>
            <span className="font-semibold text-[#082F27]">{formatLKR(invoice.amount)}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="pay-amount"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Amount received (LKR)
              </label>
              <input
                id="pay-amount"
                type="number"
                required
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
              {fieldErrors.amount && (
                <p className="mt-1 text-[12px] text-red-600">{fieldErrors.amount}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="pay-method"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Payment method
              </label>
              <select
                id="pay-method"
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as 'cash' | 'bank_transfer')
                }
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              >
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="pay-ref"
              className="block text-[13px] font-semibold text-[#111827] mb-1.5"
            >
              Reference / slip number{' '}
              <span className="font-normal text-[#6B7280]">(optional)</span>
            </label>
            <input
              id="pay-ref"
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder={
                paymentMethod === 'bank_transfer'
                  ? 'e.g. BOC-2026-44812'
                  : 'e.g. CASH-DESK-01'
              }
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
            />
            {fieldErrors.reference_no && (
              <p className="mt-1 text-[12px] text-red-600">{fieldErrors.reference_no}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="pay-notes"
              className="block text-[13px] font-semibold text-[#111827] mb-1.5"
            >
              Notes <span className="font-normal text-[#6B7280]">(optional)</span>
            </label>
            <textarea
              id="pay-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Received at front desk..."
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] resize-none"
            />
            {fieldErrors.notes && (
              <p className="mt-1 text-[12px] text-red-600">{fieldErrors.notes}</p>
            )}
          </div>

          <div className="pt-3 border-t border-[#D8E4DF] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 text-[14px] font-semibold rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-[14px] font-semibold rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white transition-colors disabled:opacity-50"
            >
              {submitting ? 'Recording...' : 'Record payment & issue receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
