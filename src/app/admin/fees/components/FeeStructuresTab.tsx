'use client';

import { useState } from 'react';
import { FilePlus2, Pencil, Plus, Power } from 'lucide-react';
import {
  generateInvoicesFromStructure,
  setFeeStructureActive,
  type FeeStructureItem,
} from '@/actions/fees';
import { formatLKR } from '@/lib/fees';

interface FeeStructuresTabProps {
  structures: FeeStructureItem[];
  loading: boolean;
  onCreate: () => void;
  onEdit: (structure: FeeStructureItem) => void;
  onChanged: (message: string) => void;
  onError: (message: string) => void;
}

export function FeeStructuresTab({
  structures,
  loading,
  onCreate,
  onEdit,
  onChanged,
  onError,
}: FeeStructuresTabProps) {
  const [busyId, setBusyId] = useState<number | null>(null);

  const handleGenerate = async (structure: FeeStructureItem) => {
    setBusyId(structure.id);
    const result = await generateInvoicesFromStructure(structure.id);
    setBusyId(null);

    if (!result.success) {
      onError(result.error ?? 'Could not generate invoices.');
      return;
    }

    const created = result.createdCount ?? 0;
    const skipped = result.skippedCount ?? 0;
    if (created === 0) {
      onChanged(
        `All eligible active students (${skipped}) already have an invoice for "${structure.name}".`
      );
    } else {
      onChanged(
        `Generated ${created} invoice${created === 1 ? '' : 's'} for "${structure.name}"${
          skipped > 0 ? ` (${skipped} already billed)` : ''
        }.`
      );
    }
  };

  const handleToggle = async (structure: FeeStructureItem) => {
    setBusyId(structure.id);
    const result = await setFeeStructureActive(structure.id, !structure.is_active);
    setBusyId(null);

    if (!result.success) {
      onError(result.error ?? 'Could not update fee structure status.');
      return;
    }

    onChanged(
      `"${structure.name}" is now ${structure.is_active ? 'inactive' : 'active'}.`
    );
  };

  return (
    <div className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
      <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D8E4DF]">
        <div>
          <h3 className="text-[16px] font-semibold text-[#082F27]">Fee Structures</h3>
          <p className="text-[13px] text-[#6B7280] mt-0.5">
            Create term fee plans and generate student invoices without duplicating existing ones.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" />
          New fee structure
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[14px]">
          <thead>
            <tr className="border-b border-[#D8E4DF] text-[12px] font-medium text-[#6B7280] uppercase tracking-wider bg-[#F5F8F7]">
              <th className="py-3.5 px-5">FEE PLAN</th>
              <th className="py-3.5 px-5">CLASS</th>
              <th className="py-3.5 px-5">TERM & MONTH</th>
              <th className="py-3.5 px-5">AMOUNT</th>
              <th className="py-3.5 px-5">DUE DATE</th>
              <th className="py-3.5 px-5">STATUS</th>
              <th className="py-3.5 px-5 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8E4DF]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#6B7280]">
                  Loading fee structures...
                </td>
              </tr>
            ) : structures.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                  No fee structures yet. Click &quot;New fee structure&quot; to create one.
                </td>
              </tr>
            ) : (
              structures.map((item) => {
                const isBusy = busyId === item.id;
                return (
                  <tr key={item.id} className="hover:bg-[#F5F8F7]/60 transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-semibold text-[#111827]">{item.name}</div>
                      {item.description && (
                        <div className="text-[12px] text-[#6B7280] mt-0.5 line-clamp-1">
                          {item.description}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">{item.class_name}</td>
                    <td className="py-4 px-5 text-[#374151]">
                      {item.term} · {item.billing_month}
                    </td>
                    <td className="py-4 px-5 font-semibold text-[#111827]">
                      {formatLKR(item.amount)}
                    </td>
                    <td className="py-4 px-5 text-[#6B7280]">{item.due_date}</td>
                    <td className="py-4 px-5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                          item.is_active
                            ? 'bg-emerald-50 text-[#187055] border border-emerald-100'
                            : 'bg-slate-100 text-[#6B7280] border border-slate-200'
                        }`}
                      >
                        {item.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy || !item.is_active}
                          onClick={() => handleGenerate(item)}
                          title="Generate invoices for active students"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#187055] hover:bg-[#145C46] text-white text-[12px] font-semibold transition-colors disabled:opacity-40"
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                          {isBusy ? 'Working...' : 'Generate invoices'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onEdit(item)}
                          aria-label={`Edit ${item.name}`}
                          className="p-2 rounded-[10px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors disabled:opacity-40"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggle(item)}
                          aria-label={item.is_active ? `Deactivate ${item.name}` : `Activate ${item.name}`}
                          title={item.is_active ? 'Deactivate' : 'Activate'}
                          className="p-2 rounded-[10px] border border-[#B8D3C8] bg-white text-[#374151] hover:bg-[#F5F8F7] transition-colors disabled:opacity-40"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
