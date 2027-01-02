'use client';

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  createFeeStructure,
  updateFeeStructure,
  type FeeClassOption,
  type FeeStructureItem,
} from '@/actions/fees';
import { FEE_TERMS } from '@/lib/validations/fees';

interface FeeStructureModalProps {
  classes: FeeClassOption[];
  editing: FeeStructureItem | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function FeeStructureModal({
  classes,
  editing,
  onClose,
  onSaved,
}: FeeStructureModalProps) {
  const [name, setName] = useState(editing?.name ?? '');
  const [classId, setClassId] = useState<string>(
    editing?.class_id ? String(editing.class_id) : ''
  );
  const [term, setTerm] = useState<(typeof FEE_TERMS)[number]>(
    (editing?.term as (typeof FEE_TERMS)[number]) ?? 'Term 1'
  );
  const [billingMonth, setBillingMonth] = useState(editing?.billing_month ?? '');
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '');
  const [dueDate, setDueDate] = useState(editing?.due_date ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    const payload = {
      name,
      class_id: classId ? Number(classId) : null,
      term,
      billing_month: billingMonth,
      amount: Number(amount),
      due_date: dueDate,
      description,
    };

    const result = editing
      ? await updateFeeStructure(editing.id, payload)
      : await createFeeStructure(payload);

    setSubmitting(false);

    if (!result.success) {
      setError(result.error ?? 'Could not save fee structure.');
      setFieldErrors(result.fieldErrors ?? {});
      return;
    }

    onSaved(
      editing
        ? `Updated fee structure "${name.trim()}".`
        : `Created fee structure "${name.trim()}".`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fee-structure-modal-title"
    >
      <div
        className="absolute inset-0 bg-[#082F27]/50 backdrop-blur-xs"
        onClick={() => !submitting && onClose()}
      />

      <div className="relative w-full max-w-lg rounded-[20px] bg-white border border-[#D8E4DF] shadow-2xl overflow-hidden">
        <div className="px-6 pt-6 pb-4 border-b border-[#D8E4DF] flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-widest uppercase text-[#187055]">
              ADMIN PORTAL
            </p>
            <h3
              id="fee-structure-modal-title"
              className="text-2xl font-semibold text-[#082F27] mt-1"
            >
              {editing ? 'Edit fee structure' : 'Create fee structure'}
            </h3>
            <p className="text-[13px] text-[#6B7280] mt-0.5">
              Define a tuition or activity fee plan that can be billed to students.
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

          <div>
            <label
              htmlFor="fee-name"
              className="block text-[13px] font-semibold text-[#111827] mb-1.5"
            >
              Fee name
            </label>
            <input
              id="fee-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Term 1 Tuition Fee"
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-[12px] text-red-600">{fieldErrors.name}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="fee-class"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Target class
              </label>
              <select
                id="fee-class"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              >
                <option value="">All classes</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={String(cls.id)}>
                    {cls.name}
                  </option>
                ))}
              </select>
              {fieldErrors.class_id && (
                <p className="mt-1 text-[12px] text-red-600">{fieldErrors.class_id}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="fee-term"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Term
              </label>
              <select
                id="fee-term"
                value={term}
                onChange={(e) => setTerm(e.target.value as (typeof FEE_TERMS)[number])}
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              >
                {FEE_TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="fee-month"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Billing month
              </label>
              <input
                id="fee-month"
                type="text"
                required
                value={billingMonth}
                onChange={(e) => setBillingMonth(e.target.value)}
                placeholder="e.g. January 2027"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
              {fieldErrors.billing_month && (
                <p className="mt-1 text-[12px] text-red-600">{fieldErrors.billing_month}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="fee-amount"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Amount (LKR)
              </label>
              <input
                id="fee-amount"
                type="number"
                required
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="15000"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
              {fieldErrors.amount && (
                <p className="mt-1 text-[12px] text-red-600">{fieldErrors.amount}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="fee-due-date"
              className="block text-[13px] font-semibold text-[#111827] mb-1.5"
            >
              Due date
            </label>
            <input
              id="fee-due-date"
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
            />
            {fieldErrors.due_date && (
              <p className="mt-1 text-[12px] text-red-600">{fieldErrors.due_date}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="fee-description"
              className="block text-[13px] font-semibold text-[#111827] mb-1.5"
            >
              Description <span className="font-normal text-[#6B7280]">(optional)</span>
            </label>
            <textarea
              id="fee-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Included items or billing notes..."
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] resize-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-[12px] text-red-600">{fieldErrors.description}</p>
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
              {submitting ? 'Saving...' : editing ? 'Save changes' : 'Create structure'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
