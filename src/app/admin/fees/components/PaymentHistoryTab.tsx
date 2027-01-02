'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, Receipt, Search } from 'lucide-react';
import type { FeeLedgerItem } from '@/actions/fees';
import { formatLKR, formatPaymentMethod } from '@/lib/fees';

interface PaymentHistoryTabProps {
  payments: FeeLedgerItem[];
  loading: boolean;
  onViewReceipt: (invoiceId: string) => void;
}

export function PaymentHistoryTab({
  payments,
  loading,
  onViewReceipt,
}: PaymentHistoryTabProps) {
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return payments.filter((item) => {
      const matchesSearch =
        q === '' ||
        item.student_name.toLowerCase().includes(q) ||
        item.admission_number.toLowerCase().includes(q) ||
        item.invoice_number.toLowerCase().includes(q) ||
        (item.receipt_number ?? '').toLowerCase().includes(q) ||
        (item.reference_no ?? '').toLowerCase().includes(q);

      const matchesMethod =
        methodFilter === 'All' || item.payment_method === methodFilter;

      return matchesSearch && matchesMethod;
    });
  }, [payments, search, methodFilter]);

  return (
    <div className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
      <div className="p-5 flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by receipt no, invoice no, student name, reference..."
            className="w-full pl-11 pr-4 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
          />
        </div>

        <div className="relative w-full sm:w-auto">
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="appearance-none w-full sm:w-auto pl-4 pr-9 py-2.5 text-[14px] font-semibold rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors focus:outline-none"
          >
            <option value="All">All methods</option>
            <option value="cash">Cash</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="card">Card</option>
            <option value="online_gateway">Online gateway</option>
          </select>
          <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[14px]">
          <thead>
            <tr className="border-t border-b border-[#D8E4DF] text-[12px] font-medium text-[#6B7280] uppercase tracking-wider bg-[#F5F8F7]">
              <th className="py-3.5 px-5">RECEIPT / INVOICE</th>
              <th className="py-3.5 px-5">STUDENT</th>
              <th className="py-3.5 px-5">METHOD</th>
              <th className="py-3.5 px-5">AMOUNT PAID</th>
              <th className="py-3.5 px-5">PAID ON</th>
              <th className="py-3.5 px-5">REFERENCE</th>
              <th className="py-3.5 px-5 text-right">RECEIPT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8E4DF]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#6B7280]">
                  Loading payment history...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                  No recorded payments found.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#F5F8F7]/60 transition-colors">
                  <td className="py-4 px-5">
                    <div className="font-semibold text-[#111827]">
                      {item.receipt_number ?? 'Pending receipt ID'}
                    </div>
                    <div className="text-[12px] text-[#6B7280]">{item.invoice_number}</div>
                  </td>
                  <td className="py-4 px-5">
                    <div className="font-semibold text-[#111827]">{item.student_name}</div>
                    <div className="text-[12px] text-[#6B7280]">
                      {item.admission_number} · {item.class_name}
                    </div>
                  </td>
                  <td className="py-4 px-5 text-[#374151]">
                    {formatPaymentMethod(item.payment_method)}
                  </td>
                  <td className="py-4 px-5 font-semibold text-[#187055]">
                    {formatLKR(item.amount_paid || item.amount)}
                  </td>
                  <td className="py-4 px-5 text-[#6B7280]">
                    {item.paid_at
                      ? new Date(item.paid_at).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—'}
                  </td>
                  <td className="py-4 px-5 text-[#6B7280] text-[13px]">
                    {item.reference_no || '—'}
                  </td>
                  <td className="py-4 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onViewReceipt(item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] text-[12px] font-semibold transition-colors"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      View receipt
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
