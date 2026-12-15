'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';
import {
  getFeeClassOptions,
  getFeeLedger,
  getFeeStructures,
  getPaymentHistory,
  getPaymentReceipt,
  type FeeClassOption,
  type FeeLedgerItem,
  type FeeStructureItem,
  type PaymentReceiptData,
} from '@/actions/fees';
import {
  formatLKR,
  getInvoiceDisplayStatus,
  summarizeInvoices,
  toISODate,
} from '@/lib/fees';
import { FeeStructureModal } from './components/FeeStructureModal';
import { FeeStructuresTab } from './components/FeeStructuresTab';
import { PaymentHistoryTab } from './components/PaymentHistoryTab';
import { PaymentReceiptModal } from './components/PaymentReceiptModal';
import { RecordPaymentModal } from './components/RecordPaymentModal';

type FeesTab = 'invoices' | 'structures' | 'history';
type InvoiceFilter = 'All' | 'Unpaid' | 'Overdue' | 'Paid';

export default function AdminFeesPage() {
  const [activeTab, setActiveTab] = useState<FeesTab>('invoices');

  const [invoices, setInvoices] = useState<FeeLedgerItem[]>([]);
  const [structures, setStructures] = useState<FeeStructureItem[]>([]);
  const [payments, setPayments] = useState<FeeLedgerItem[]>([]);
  const [classes, setClasses] = useState<FeeClassOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InvoiceFilter>('All');

  const [structureModalOpen, setStructureModalOpen] = useState(false);
  const [editingStructure, setEditingStructure] = useState<FeeStructureItem | null>(null);
  const [recordingInvoice, setRecordingInvoice] = useState<FeeLedgerItem | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceiptData | null>(null);

  const todayISO = useMemo(() => toISODate(), []);

  const fetchAllData = useCallback(async () => {
    const [ledgerRes, structuresRes, historyRes, classOptions] = await Promise.all([
      getFeeLedger(),
      getFeeStructures(),
      getPaymentHistory(),
      getFeeClassOptions(),
    ]);

    setInvoices(ledgerRes.invoices);
    setStructures(structuresRes.structures);
    setPayments(historyRes.payments);
    setClasses(classOptions);

    const firstError = ledgerRes.error ?? structuresRes.error ?? historyRes.error ?? null;
    setErrorBanner(firstError);
    setLoading(false);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await fetchAllData();
  }, [fetchAllData]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [ledgerRes, structuresRes, historyRes, classOptions] = await Promise.all([
        getFeeLedger(),
        getFeeStructures(),
        getPaymentHistory(),
        getFeeClassOptions(),
      ]);
      if (!active) return;
      setInvoices(ledgerRes.invoices);
      setStructures(structuresRes.structures);
      setPayments(historyRes.payments);
      setClasses(classOptions);
      setErrorBanner(ledgerRes.error ?? structuresRes.error ?? historyRes.error ?? null);
      setLoading(false);
    })();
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
  }, [invoices, search, statusFilter, todayISO]);

  const handleOpenReceipt = async (invoiceId: string) => {
    setErrorBanner(null);
    const result = await getPaymentReceipt(invoiceId);
    if (!result.success || !result.receipt) {
      setErrorBanner(result.error ?? 'Could not load receipt.');
      return;
    }
    setActiveReceipt(result.receipt);
  };

  const handleStructureSaved = (message: string) => {
    setStructureModalOpen(false);
    setEditingStructure(null);
    setSuccessBanner(message);
    setErrorBanner(null);
    void loadAll();
  };

  const handlePaymentRecorded = async (invoiceId: string, receiptNumber: string) => {
    setRecordingInvoice(null);
    setSuccessBanner(
      receiptNumber
        ? `Payment recorded. Receipt ${receiptNumber} issued.`
        : 'Payment recorded successfully.'
    );
    setErrorBanner(null);
    await loadAll();
    await handleOpenReceipt(invoiceId);
  };

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      {/* Header */}
      <div>
        <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
          ADMINISTRATOR CONSOLE
        </p>
        <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
          Fees &amp; Billing Management
        </h2>
        <p className="text-[14px] text-[#6B7280] mt-1">
          Manage fee structures, monitor unpaid &amp; overdue balances, record payments, and issue receipts.
        </p>
      </div>

      {/* Status Alerts */}
      {successBanner && (
        <div className="flex items-center justify-between gap-4 rounded-[14px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-[#082F27]">
          <span>{successBanner}</span>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="text-[12px] font-semibold text-[#187055] hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorBanner && (
        <div className="flex items-center justify-between gap-4 rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-[12px] font-semibold text-red-800 hover:underline"
          >
            Dismiss
          </button>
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
          <p className="text-[12px] font-medium text-amber-600 mt-1">
            {metrics.unpaidCount} unpaid invoice{metrics.unpaidCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
          <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
            <span>Overdue Fees</span>
            <div className="w-9 h-9 rounded-[12px] bg-red-50 text-red-600 flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#111827] mt-2">
            {formatLKR(metrics.overdue)}
          </p>
          <p className="text-[12px] font-medium text-red-600 mt-1">
            {metrics.overdueCount} past due date
          </p>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#D8E4DF]">
          <div className="flex items-center justify-between text-[#6B7280] text-[12px] font-medium">
            <span>Total Invoices</span>
            <div className="w-9 h-9 rounded-[12px] bg-[#F5F8F7] text-[#082F27] flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#111827] mt-2">{invoices.length}</p>
          <p className="text-[12px] font-medium text-[#6B7280] mt-1">
            {structures.filter((s) => s.is_active).length} active fee plan
            {structures.filter((s) => s.is_active).length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#D8E4DF] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('invoices')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] text-[14px] font-semibold transition-colors ${
            activeTab === 'invoices'
              ? 'bg-[#187055] text-white'
              : 'bg-white text-[#374151] border border-[#D8E4DF] hover:bg-[#F5F8F7]'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Invoices &amp; Unpaid
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('structures')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] text-[14px] font-semibold transition-colors ${
            activeTab === 'structures'
              ? 'bg-[#187055] text-white'
              : 'bg-white text-[#374151] border border-[#D8E4DF] hover:bg-[#F5F8F7]'
          }`}
        >
          <Layers className="w-4 h-4" />
          Fee Structures
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] text-[14px] font-semibold transition-colors ${
            activeTab === 'history'
              ? 'bg-[#187055] text-white'
              : 'bg-white text-[#374151] border border-[#D8E4DF] hover:bg-[#F5F8F7]'
          }`}
        >
          <History className="w-4 h-4" />
          Payment History
        </button>
      </div>

      {/* Tab 1: Invoices & Unpaid Ledger */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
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
                onChange={(e) => setStatusFilter(e.target.value as InvoiceFilter)}
                className="appearance-none w-full sm:w-auto pl-4 pr-9 py-2.5 text-[14px] font-semibold rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors focus:outline-none"
              >
                <option value="All">All statuses</option>
                <option value="Unpaid">Unpaid (Pending &amp; Overdue)</option>
                <option value="Overdue">Overdue only</option>
                <option value="Paid">Paid</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-t border-b border-[#D8E4DF] text-[12px] font-medium text-[#6B7280] uppercase tracking-wider bg-[#F5F8F7]">
                  <th className="py-3.5 px-5">INVOICE NO</th>
                  <th className="py-3.5 px-5">STUDENT</th>
                  <th className="py-3.5 px-5">TERM &amp; MONTH</th>
                  <th className="py-3.5 px-5">AMOUNT</th>
                  <th className="py-3.5 px-5">DUE DATE</th>
                  <th className="py-3.5 px-5">STATUS</th>
                  <th className="py-3.5 px-5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E4DF]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#6B7280]">
                      Loading invoices...
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                      No invoices match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => {
                    const displayStatus = getInvoiceDisplayStatus(inv, todayISO);
                    return (
                      <tr key={inv.id} className="hover:bg-[#F5F8F7]/60 transition-colors">
                        <td className="py-4 px-5 font-semibold text-[#111827]">
                          {inv.invoice_number}
                        </td>
                        <td className="py-4 px-5">
                          <div className="font-semibold text-[#111827]">
                            {inv.student_name}
                          </div>
                          <div className="text-[12px] text-[#6B7280]">
                            {inv.admission_number} · {inv.class_name}
                          </div>
                        </td>
                        <td className="py-4 px-5 text-[#374151]">
                          {inv.term} · {inv.billing_month}
                        </td>
                        <td className="py-4 px-5 font-semibold text-[#111827]">
                          {formatLKR(inv.amount)}
                        </td>
                        <td className="py-4 px-5 text-[#6B7280]">{inv.due_date}</td>
                        <td className="py-4 px-5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                              displayStatus === 'paid'
                                ? 'bg-emerald-50 text-[#187055] border border-emerald-100'
                                : displayStatus === 'overdue'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {displayStatus === 'paid'
                              ? 'Paid'
                              : displayStatus === 'overdue'
                              ? 'Overdue'
                              : 'Pending'}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right">
                          {inv.status === 'paid' ? (
                            <button
                              type="button"
                              onClick={() => void handleOpenReceipt(inv.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] text-[12px] font-semibold transition-colors"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              Receipt
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setRecordingInvoice(inv)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#187055] hover:bg-[#145C46] text-white text-[12px] font-semibold transition-colors"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              Record payment
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Fee Structures */}
      {activeTab === 'structures' && (
        <FeeStructuresTab
          structures={structures}
          loading={loading}
          onCreate={() => {
            setEditingStructure(null);
            setStructureModalOpen(true);
          }}
          onEdit={(item) => {
            setEditingStructure(item);
            setStructureModalOpen(true);
          }}
          onChanged={(message) => {
            setSuccessBanner(message);
            setErrorBanner(null);
            void loadAll();
          }}
          onError={(message) => setErrorBanner(message)}
        />
      )}

      {/* Tab 3: Payment History */}
      {activeTab === 'history' && (
        <PaymentHistoryTab
          payments={payments}
          loading={loading}
          onViewReceipt={(invoiceId) => void handleOpenReceipt(invoiceId)}
        />
      )}

      {/* Modals */}
      {structureModalOpen && (
        <FeeStructureModal
          classes={classes}
          editing={editingStructure}
          onClose={() => {
            setStructureModalOpen(false);
            setEditingStructure(null);
          }}
          onSaved={handleStructureSaved}
        />
      )}

      {recordingInvoice && (
        <RecordPaymentModal
          invoice={recordingInvoice}
          onClose={() => setRecordingInvoice(null)}
          onRecorded={(invoiceId, receiptNo) =>
            void handlePaymentRecorded(invoiceId, receiptNo)
          }
        />
      )}

      {activeReceipt && (
        <PaymentReceiptModal
          receipt={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
