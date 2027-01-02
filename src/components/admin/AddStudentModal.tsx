'use client';

import { useMemo, useState, useTransition } from 'react';
import { UserPlus, X } from 'lucide-react';
import { createStudent, StudentRecord } from '@/actions/students';
import AccountCredentialsSummary from '@/components/shared/AccountCredentialsSummary';
import { generateTemporaryPassword } from '@/lib/security/passwords';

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
  const [parentMode, setParentMode] = useState<'create' | 'link'>('create');
  const [parentSearch, setParentSearch] = useState('');
  const [selectedParent, setSelectedParent] = useState<ParentOption | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [credentials, setCredentials] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);

  const filteredParents = useMemo(() => {
    const query = parentSearch.trim().toLowerCase();
    if (!query) return parents.slice(0, 8);
    return parents
      .filter((parent) =>
        [parent.full_name, parent.email, parent.phone ?? '']
          .some((value) => value.toLowerCase().includes(query))
      )
      .slice(0, 8);
  }, [parents, parentSearch]);

  if (!isOpen) return null;

  const handleClose = () => {
    setFormError(null);
    setCredentials(null);
    setParentMode('create');
    setParentSearch('');
    setSelectedParent(null);
    setTemporaryPassword('');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set('parent_mode', parentMode);
    if (parentMode === 'link' && selectedParent) {
      formData.set('parent_id', selectedParent.id);
    } else {
      formData.delete('parent_id');
    }

    startTransition(async () => {
      const res = await createStudent(formData);
      if ('error' in res && res.error) {
        setFormError(res.error);
        return;
      }

      if ('student' in res) {
        onStudentAdded(res.student);
        form.reset();
        if (res.credentials) {
          setCredentials(res.credentials);
        } else {
          handleClose();
        }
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
            onClick={handleClose}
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

        {credentials ? (
          <div className="mt-5 space-y-4">
            <div>
              <h4 className="text-[16px] font-semibold text-[#082F27]">Student and parent account created</h4>
              <p className="mt-1 text-[13px] text-[#6B7280]">Share these parent sign-in details securely. They will only be shown once.</p>
            </div>
            <AccountCredentialsSummary
              email={credentials.email}
              temporaryPassword={credentials.temporaryPassword}
              buttonLabel="Copy Credentials"
            />
            <button
              type="button"
              onClick={handleClose}
              className="w-full px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px]"
            >
              Done
            </button>
          </div>
        ) : (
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

          <section className="space-y-3 rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] p-4">
            <h4 className="text-[13px] font-semibold text-[#082F27]">Parent account</h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={parentMode === 'create'}
                onClick={() => {
                  setParentMode('create');
                  setSelectedParent(null);
                  setParentSearch('');
                }}
                className={`rounded-[10px] px-3 py-2 text-[12px] font-semibold transition-colors ${
                  parentMode === 'create'
                    ? 'bg-[#187055] text-white'
                    : 'border border-[#B8D3C8] bg-white text-[#082F27]'
                }`}
              >
                Create New Parent Account
              </button>
              <button
                type="button"
                aria-pressed={parentMode === 'link'}
                onClick={() => setParentMode('link')}
                className={`rounded-[10px] px-3 py-2 text-[12px] font-semibold transition-colors ${
                  parentMode === 'link'
                    ? 'bg-[#187055] text-white'
                    : 'border border-[#B8D3C8] bg-white text-[#082F27]'
                }`}
              >
                Link Existing Parent
              </button>
            </div>
            {parentMode === 'create' ? (
              <div className="space-y-3">
                <div>
                  <label htmlFor="parent-full-name" className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Parent Full Name *
                  </label>
                  <input
                    id="parent-full-name"
                    type="text"
                    name="parent_full_name"
                    required
                    placeholder="e.g. Nadeesha Perera"
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="parent-email" className="block text-[12px] font-medium text-[#374151] mb-1.5">
                      Email *
                    </label>
                    <input
                      id="parent-email"
                      type="email"
                      name="parent_email"
                      required
                      placeholder="parent@example.com"
                      className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151]"
                    />
                  </div>
                  <div>
                    <label htmlFor="parent-phone" className="block text-[12px] font-medium text-[#374151] mb-1.5">
                      Phone *
                    </label>
                    <input
                      id="parent-phone"
                      type="tel"
                      name="parent_phone"
                      required
                      placeholder="+94 77 123 4567"
                      className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="parent-temporary-password" className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Temporary Password *
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="parent-temporary-password"
                      type="text"
                      name="parent_temporary_password"
                      required
                      minLength={8}
                      value={temporaryPassword}
                      onChange={(event) => setTemporaryPassword(event.target.value)}
                      className="min-w-0 flex-1 px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151]"
                    />
                    <button
                      type="button"
                      onClick={() => setTemporaryPassword(generateTemporaryPassword())}
                      className="shrink-0 rounded-[12px] border border-[#B8D3C8] bg-white px-3 text-[12px] font-semibold text-[#082F27] hover:bg-[#E8F0EC]"
                    >
                      Generate
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="existing-parent-search" className="block text-[12px] font-medium text-[#374151] mb-1.5">
                  Search parent by name, email, or phone *
                </label>
                <input
                  id="existing-parent-search"
                  type="search"
                  value={parentSearch}
                  onChange={(event) => {
                    setParentSearch(event.target.value);
                    setSelectedParent(null);
                  }}
                  placeholder="Type a name, email, or phone number"
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151]"
                />
                {selectedParent ? (
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-[10px] border border-[#B8D3C8] bg-white p-3 text-[12px]">
                    <span className="min-w-0 truncate text-[#082F27]">
                      {selectedParent.full_name} · {selectedParent.email}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedParent(null);
                        setParentSearch('');
                      }}
                      className="shrink-0 font-semibold text-[#187055] hover:underline"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 max-h-36 overflow-y-auto rounded-[10px] border border-[#D8E4DF] bg-white">
                    {filteredParents.length > 0 ? filteredParents.map((parent) => (
                      <button
                        key={parent.id}
                        type="button"
                        onClick={() => {
                          setSelectedParent(parent);
                          setParentSearch(`${parent.full_name} · ${parent.email}`);
                        }}
                        className="block w-full border-b border-[#E5E7EB] px-3 py-2.5 text-left last:border-0 hover:bg-[#F5F8F7]"
                      >
                        <span className="block text-[13px] font-semibold text-[#082F27]">{parent.full_name}</span>
                        <span className="block text-[12px] text-[#6B7280]">{parent.email}{parent.phone ? ` · ${parent.phone}` : ''}</span>
                      </button>
                    )) : (
                      <p className="p-3 text-[12px] text-[#6B7280]">No matching parent accounts found.</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Emergency Contact */}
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
              onClick={handleClose}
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
        )}
      </div>
    </div>
  );
}
