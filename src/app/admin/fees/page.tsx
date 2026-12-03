'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Receipt,
  Search,
  Filter,
  DollarSign,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import { getInvoices, FeeInvoiceItem } from '@/actions/payments';

export default function AdminFeesPage() {
  const [invoices, setInvoices] = useState<FeeInvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    async function load() {
      setLoading(true);
      const data = await getInvoices();
      setInvoices(data);
      setLoading(false);
    }
    load();
  }, []);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const q = search.toLowerCase().trim();
      const studentName = `${inv.student?.first_name || ''} ${inv.student?.last_name || ''}`.toLowerCase();
      const admNum = (inv.student?.admission_number || '').toLowerCase();
      const invNum = inv.invoice_number.toLowerCase();

      const matchesSearch =
        q === '' ||
        studentName.includes(q) ||
        admNum.includes(q) ||
        invNum.includes(q);

      const matchesStatus =
        statusFilter === 'All' || inv.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let collected = 0;
    let pending = 0;
    invoices.forEach((i) => {
      if (i.status === 'paid') collected += Number(i.amount_paid);
      if (i.status === 'pending') pending += Number(i.amount);
    });
    return { collected, pending };
  }, [invoices]);

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      {/* Header */}
      <div>
        <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
          ADMINISTRATOR CONSOLE
        </p>
        <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
          Fees & Billing Management
        </h2>
        <p className="text-[14px] text-[#6B7280] mt-1">
          Monitor tuition settlements, outstanding balances, and transaction logs.
        </p>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
          <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
            <span>Collected Fees</span>
            <div className="w-9 h-9 rounded-[12px] bg-[#F5F8F7] text-[#187055] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#111827] mt-2">
            LKR {metrics.collected.toLocaleString()}
          </p>
          <p className="text-[12px] font-medium text-[#187055] mt-1">Directly cleared through portal</p>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
          <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
            <span>Pending Outstandings</span>
            <div className="w-9 h-9 rounded-[12px] bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#111827] mt-2">
            LKR {metrics.pending.toLocaleString()}
          </p>
          <p className="text-[12px] font-medium text-amber-600 mt-1">Awaiting parent action</p>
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
          <p className="text-[12px] font-medium text-[#6B7280] mt-1">Term 3 cycle</p>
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
              className="w-full pl-11 pr-4 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
            />
          </div>

          <div className="relative w-full sm:w-auto">
            <select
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
                <th className="py-3 px-5 text-right">REFERENCE</th>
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
                      {inv.reference_no || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}