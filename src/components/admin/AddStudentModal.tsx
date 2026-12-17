'use client';

import { useState, useTransition } from 'react';
import { UserPlus, X } from 'lucide-react';
import { createStudent, StudentRecord } from '@/actions/students';

interface ParentOption {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
}

interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  classes: { id: number; name: string }[];
  parents?: ParentOption[];
  onStudentAdded: (newStudent: StudentRecord) => void;
}

export default function AddStudentModal({
  isOpen,
  onClose,
  classes,
  parents = [],
  onStudentAdded,
}: AddStudentModalProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createStudent(formData);
      if (res?.error) {
        setFormError(res.error);
        return;
      }

      if (res?.student) {
        onStudentAdded(res.student);
        onClose();
        form.reset();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center font-sans text-[#374151] justify-center bg-[#082F27]/60 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-student-title"
        className="bg-white rounded-[16px] border border-[#D8E4DF] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[12px] bg-[#F5F8F7] text-[#187055] flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <h3 id="add-student-title" className="text-[16px] font-semibold text-[#111827]">
              Register New Student
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-[12px] bg-[#F5F8F7] hover:bg-[#E8F0EC] text-[#082F27] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {formError && (
          <div role="alert" className="mt-3 p-3 rounded-[12px] bg-red-50 text-red-600 text-[12px] font-medium border border-red-200">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {/* First Name & Last Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                First Name *
              </label>
              <input
                type="text"
                name="first_name"
                required
                placeholder="e.g. Aarav"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Last Name *
              </label>
              <input
                type="text"
                name="last_name"
                required
                placeholder="e.g. Perera"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
            </div>
          </div>

          {/* Linked Parent Account & Emergency Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Link Parent Account
              </label>
              <select
                name="parent_id"
                defaultValue=""
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              >
                <option value="">Unlinked / Link later</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} ({p.email})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Emergency Contact No *
              </label>
              <input
                type="text"
                name="emergency_contact"
                required
                placeholder="+94 77 123 4567"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
            </div>
          </div>

          {/* Class & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Assign Class
              </label>
              <select
                name="class_id"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              >
                <option value="">Select Class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Status
              </label>
              <select
                name="status"
                defaultValue="Active"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              >
                <option value="Active">Active</option>
                <option value="Needs attention">Needs attention</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Date of Birth & Gender */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Date of Birth *
              </label>
              <input
                type="date"
                name="date_of_birth"
                required
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Gender *
              </label>
              <select
                name="gender"
                required
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          </div>

          {/* Blood Group & Allergies */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Blood Group
              </label>
              <input
                type="text"
                name="blood_group"
                placeholder="e.g. O+"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Allergies
              </label>
              <input
                type="text"
                name="allergies"
                placeholder="e.g. Peanuts (optional)"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors disabled:opacity-60"
            >
              {isPending ? 'Saving...' : 'Save Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
