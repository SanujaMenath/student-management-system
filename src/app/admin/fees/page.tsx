'use client';

import { useState, useEffect, useMemo, useTransition } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  History,
  Layers,
  Receipt,
  Search,
  Clock,
  CheckCircle2,
  ChevronDown,
  Plus,
  X,
} from 'lucide-react';
import { getInvoices, processPortalPayment, type FeeInvoiceItem } from '@/actions/payments';
import { createFeeInvoice } from '@/actions/fees';
import { getStudents, type StudentRecord } from '@/actions/students';

export default function AdminFeesPage() {
  const [invoices, setInvoices] = useState<FeeInvoiceItem[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    Promise.all([getInvoices(), getStudents()])
      .then(([invData, stuData]) => {
        if (!active) return;
        setInvoices(invData);
        setStudents(stuData);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const metrics = useMemo(
    () => summarizeInvoices(invoices, todayISO),
    [invoices, todayISO]
  );

  const filteredInvoices = useMemo(() => {
    const q = search.toLowerCase().trim();
    return invoices.filter((inv) => {
      const displayStatus = getInvoiceDisplayStatus(inv, todayISO);

      const matchesSearch =
        q === '' ||
        inv.student_name.toLowerCase().includes(q) ||
        inv.admission_number.toLowerCase().includes(q) ||
        inv.invoice_number.toLowerCase().includes(q) ||
        inv.class_name.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Paid' && displayStatus === 'paid') ||
        (statusFilter === 'Overdue' && displayStatus === 'overdue') ||
        (statusFilter === 'Unpaid' &&
          (displayStatus === 'pending' || displayStatus === 'overdue'));

      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter]);

  const metrics = useMemo(() => {
    let collected = 0;
    let pending = 0;
    invoices.forEach((i) => {
      if (i.status === 'paid') collected += Number(i.amount_paid);
      if (i.status === 'pending') pending += Number(i.amount);
    });
    return { collected, pending };
  }, [invoices]);

  const handleCreateInvoice = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const fd = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createFeeInvoice(fd);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }
      if (res?.invoice) {
        setInvoices((prev) => [res.invoice as unknown as FeeInvoiceItem, ...prev]);
      }
      setIsCreateOpen(false);
    });
  };

  const handleMarkSettled = (inv: FeeInvoiceItem) => {
    setErrorMsg(null);
    startTransition(async () => {
      const ref = `ADM-${Date.now().toString().slice(-6)}`;
      const res = await processPortalPayment({
        invoiceId: inv.id,
        amount: Number(inv.amount),
        paymentMethod: 'cash',
        referenceNo: ref,
      });
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }
      setInvoices((prev) =>
        prev.map((item) =>
          item.id === inv.id
            ? {
                ...item,
                status: 'paid',
                amount_paid: inv.amount,
                payment_method: 'cash',
                reference_no: ref,
              }
            : item
        )
      );
    });
  };

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
            ADMINISTRATOR CONSOLE
          </p>
          <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
            Fees & Billing Management
          </h2>
          <p className="text-[14px] text-[#6B7280] mt-1">
            Monitor tuition settlements, create invoices, and reconcile payments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setIsCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create invoice
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-[13px] font-medium">
          {errorMsg}
        </div>
      )}

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
          <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
            <span>Collected Fees</span>
            <div className="w-9 h-9 rounded-[12px] bg-[#F5F8F7] text-[#187055] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#111827] mt-2">
            {formatLKR(metrics.collected)}
          </p>
          <p className="text-[12px] font-medium text-[#187055] mt-1">
            {payments.length} settled invoice{payments.length === 1 ? '' : 's'}
          </p>
          <p className="text-[12px] font-medium text-[#187055] mt-1">Settled invoices</p>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
          <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
            <span>Unpaid Outstandings</span>
            <div className="w-9 h-9 rounded-[12px] bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#111827] mt-2">
            {formatLKR(metrics.pending)}
          </p>
          <p className="text-[12px] font-medium text-amber-600 mt-1">Awaiting payment</p>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
          <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
            <span>Total Invoices</span>
            <div className="w-9 h-9 rounded-[12px] bg-[#F5F8F7] text-[#082F27] flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#111827] mt-2">
            {invoices.length}
          </p>
          <p className="text-[12px] font-medium text-[#6B7280] mt-1">All recorded terms</p>
        </div>
      </div>

      {/* Invoices Table Card */}
      <div className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
        {/* Search & Filter */}
        <div className="p-5 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by invoice number, student name, admission ID..."
              aria-label="Search invoices"
              className="w-full pl-11 pr-4 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
            />
          </div>

          <div className="relative w-full sm:w-auto">
            <select
              aria-label="Filter by invoice status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none w-full sm:w-auto pl-4 pr-9 py-2.5 text-[14px] font-semibold rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors focus:outline-none"
            >
              <option value="All">All statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
          </div>
        </div>

        {/* Invoices Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-t border-b border-[#E5E7EB] text-[12px] font-medium text-[#6B7280] uppercase tracking-wider bg-[#F5F8F7]/60">
                <th className="py-3 px-5">INVOICE NO</th>
                <th className="py-3 px-5">STUDENT</th>
                <th className="py-3 px-5">TERM & MONTH</th>
                <th className="py-3 px-5">AMOUNT</th>
                <th className="py-3 px-5">DUE DATE</th>
                <th className="py-3 px-5">STATUS</th>
                <th className="py-3 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#6B7280]">
                    Loading invoices...
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#6B7280]">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#F5F8F7]/70 transition-colors">
                    <td className="py-4 px-5 font-semibold text-[#111827]">
                      {inv.invoice_number}
                    </td>
                    <td className="py-4 px-5">
                      <div className="font-semibold text-[#111827]">
                        {inv.student?.first_name} {inv.student?.last_name}
                      </div>
                      <div className="text-[12px] text-[#6B7280]">
                        {inv.student?.admission_number}
                      </div>
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {inv.term} · {inv.billing_month}
                    </td>
                    <td className="py-4 px-5 font-semibold text-[#111827]">
                      LKR {Number(inv.amount).toLocaleString()}
                    </td>
                    <td className="py-4 px-5 text-[#6B7280]">
                      {inv.due_date}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                          inv.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {inv.status === 'paid' ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right text-[#6B7280] text-[12px] font-medium">
                      {inv.status === 'pending' ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleMarkSettled(inv)}
                          className="px-3 py-1.5 rounded-[10px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] text-[12px] font-semibold"
                        >
                          Record cash payment
                        </button>
                      ) : (
                        <span>{inv.reference_no || 'Settled'}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#082F27]/60 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-invoice-title"
            className="bg-white rounded-[16px] border border-[#D8E4DF] w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h3 id="create-invoice-title" className="text-xl font-semibold text-[#111827]">
                Create Fee Invoice
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsCreateOpen(false)}
                className="p-1.5 rounded-[12px] bg-[#F5F8F7] text-[#082F27]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                  Student *
                </label>
                <select
                  name="student_id"
                  required
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white"
                >
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name} ({s.admission_number})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Term *
                  </label>
                  <select
                    name="term"
                    required
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white"
                  >
                    <option value="Term 1">Term 1</option>
                    <option value="Term 2">Term 2</option>
                    <option value="Term 3">Term 3</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Billing Month *
                  </label>
                  <input
                    type="text"
                    name="billing_month"
                    required
                    placeholder="e.g. April 2026"
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Amount (LKR) *
                  </label>
                  <input
                    type="number"
                    name="amount"
                    min="1"
                    step="0.01"
                    required
                    placeholder="15000"
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    name="due_date"
                    required
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-[12px] border border-[#B8D3C8] bg-white text-[14px] font-semibold text-[#082F27]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold disabled:opacity-60"
                >
                  {isPending ? 'Creating...' : 'Create invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

