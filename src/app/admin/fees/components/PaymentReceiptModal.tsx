'use client';

import { Printer, X } from 'lucide-react';
import type { PaymentReceiptData } from '@/actions/fees';
import { formatLKR, formatPaymentMethod } from '@/lib/fees';

interface PaymentReceiptModalProps {
  receipt: PaymentReceiptData;
  onClose: () => void;
}

export function PaymentReceiptModal({
  receipt,
  onClose,
}: PaymentReceiptModalProps) {
  const paidDate = new Date(receipt.paid_at).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 print:static print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div
        className="absolute inset-0 bg-[#082F27]/50 backdrop-blur-xs print:hidden"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg rounded-[20px] bg-white border border-[#D8E4DF] shadow-2xl overflow-hidden print:shadow-none print:border-slate-300">
        <div className="px-6 py-5 bg-[#082F27] text-white flex items-start justify-between gap-4 print:bg-white print:text-[#082F27] print:border-b print:border-slate-200">
          <div>
            <p className="text-[11px] font-semibold tracking-widest uppercase text-emerald-200 print:text-[#187055]">
              HANDAHAMY EDUCATIONAL INSTITUTE
            </p>
            <h3 id="receipt-modal-title" className="text-xl font-semibold mt-1">
              Official Payment Receipt
            </h3>
            <p className="text-[12px] text-emerald-100/80 mt-0.5 print:text-[#6B7280]">
              No. 43/2/B, Mihindu Mawatha, Veyangoda
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="p-2 rounded-[10px] bg-white/10 hover:bg-white/20 text-white transition-colors print:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 text-[14px]">
          <div className="flex items-center justify-between rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF] px-4 py-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#6B7280] font-medium">
                Receipt Number
              </p>
              <p className="font-semibold text-[#082F27] mt-0.5">{receipt.receipt_number}</p>
            </div>
            <span className="inline-block px-3 py-1 rounded-full text-[12px] font-semibold bg-emerald-50 text-[#187055] border border-emerald-200">
              PAID
            </span>
          </div>

          <dl className="divide-y divide-[#D8E4DF] text-[13px]">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#6B7280]">Invoice number</dt>
              <dd className="font-semibold text-[#111827]">{receipt.invoice_number}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#6B7280]">Student</dt>
              <dd className="font-semibold text-[#111827] text-right">
                {receipt.student_name} ({receipt.admission_number})
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#6B7280]">Class</dt>
              <dd className="text-[#374151]">{receipt.class_name}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#6B7280]">Term & Billing Month</dt>
              <dd className="text-[#374151]">
                {receipt.term} · {receipt.billing_month}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#6B7280]">Payment method</dt>
              <dd className="text-[#374151]">{formatPaymentMethod(receipt.payment_method)}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#6B7280]">Reference</dt>
              <dd className="text-[#374151]">{receipt.reference_no || '—'}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#6B7280]">Paid on</dt>
              <dd className="text-[#374151]">{paidDate}</dd>
            </div>
            {receipt.notes && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#6B7280]">Notes</dt>
                <dd className="text-[#374151] text-right">{receipt.notes}</dd>
              </div>
            )}
          </dl>

          <div className="rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF] px-4 py-3.5 flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[#082F27]">Total Paid</span>
            <span className="text-xl font-bold text-[#187055]">
              {formatLKR(receipt.amount_paid)}
            </span>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#D8E4DF] flex items-center justify-end gap-3 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-[14px] font-semibold rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-[14px] font-semibold rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print receipt
          </button>
        </div>
      </div>
    </div>
  );
}
