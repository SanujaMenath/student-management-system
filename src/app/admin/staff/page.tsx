'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  Search,
  ChevronDown,
  ArrowRight,
  ShieldCheck,
  X,
  Trash2,
} from 'lucide-react';
import AccountCredentialsSummary from '@/components/shared/AccountCredentialsSummary';
import { generateTemporaryPassword } from '@/lib/security/passwords';
import {
  createStaffMember,
  deleteStaffMember,
  getStaffDirectory,
  updateStaffMemberStatus,
  type StaffDirectoryRecord,
  type StaffStatus,
} from '@/actions/staff-directory';

const PAGE_SIZE = 10;

export default function AdminStaffPage() {
  const [staffList, setStaffList] = useState<StaffDirectoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<StaffDirectoryRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [credentials, setCredentials] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    temporary_password: '',
    role: 'Class Teacher',
    assigned_class: '',
    contact: '',
    status: 'Active' as StaffStatus,
  });

  useEffect(() => {
    let active = true;
    getStaffDirectory()
      .then((rows) => {
        if (active) setStaffList(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return staffList.filter((member) => {
      const matchesSearch =
        q === '' ||
        member.full_name.toLowerCase().includes(q) ||
        member.id.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q) ||
        (member.assigned_class ?? '').toLowerCase().includes(q) ||
        member.contact.toLowerCase().includes(q);

      const matchesStatus =
        selectedStatus === 'All' || member.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [staffList, searchQuery, selectedStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredStaff.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedStaff = filteredStaff.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const fd = new FormData();
    fd.append('full_name', formData.full_name);
    fd.append('email', formData.email);
    fd.append('temporary_password', formData.temporary_password);
    fd.append('role', formData.role);
    fd.append('assigned_class', formData.assigned_class);
    fd.append('contact', formData.contact);
    fd.append('status', formData.status);

    startTransition(async () => {
      const res = await createStaffMember(fd);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }
      if (res?.member) {
        setStaffList((prev) => [res.member!, ...prev]);
      }
      if (res?.credentials) {
        setCredentials(res.credentials);
      }
      setFormData({
        full_name: '',
        email: '',
        temporary_password: '',
        role: 'Class Teacher',
        assigned_class: '',
        contact: '',
        status: 'Active',
      });
    });
  };

  const closeAddStaffModal = () => {
    setIsModalOpen(false);
    setCredentials(null);
  };

  const handleStatusChange = (id: string, status: StaffStatus) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateStaffMemberStatus(id, status);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }
      setStaffList((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status } : m))
      );
      setSelectedMember((prev) => (prev && prev.id === id ? { ...prev, status } : prev));
    });
  };

  const handleDeleteStaff = (id: string) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await deleteStaffMember(id);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }
      setStaffList((prev) => prev.filter((m) => m.id !== id));
      setConfirmDeleteId(null);
      setSelectedMember(null);
    });
  };

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      {/* Page Title & Add Staff Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
            ADMINISTRATOR CONSOLE
          </p>
          <h1 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
            Staff Directory
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-0.5">
            Manage staff profiles, roles, class assignments, and active status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setCredentials(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
        >
          Add staff member
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-[13px] font-medium">
          {errorMsg}
        </div>
      )}

      {/* Main Staff Data Table Card */}
      <div className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
        {/* Search & Filters Bar */}
        <div className="p-5 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search staff by name, ID, role, or class..."
              aria-label="Search staff"
              className="w-full pl-11 pr-4 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
            />
          </div>

          <div className="relative w-full sm:w-auto">
            <select
              aria-label="Filter by staff status"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(1);
              }}
              className="appearance-none w-full sm:w-auto pl-4 pr-9 py-2.5 text-[14px] font-semibold rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors focus:outline-none focus:ring-2 focus:ring-[#187055]/20"
            >
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="On leave">On leave</option>
              <option value="Inactive">Inactive</option>
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
          </div>
        </div>

        {/* Staff Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-t border-b border-[#E5E7EB] text-[12px] font-medium text-[#6B7280] uppercase tracking-wider bg-[#F5F8F7]/60">
                <th className="py-3 px-5">STAFF ID</th>
                <th className="py-3 px-5">STAFF MEMBER</th>
                <th className="py-3 px-5">ROLE</th>
                <th className="py-3 px-5">ASSIGNED CLASS</th>
                <th className="py-3 px-5">CONTACT</th>
                <th className="py-3 px-5">STATUS</th>
                <th className="py-3 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-[14px]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    Loading staff directory...
                  </td>
                </tr>
              ) : paginatedStaff.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    No staff members found. Click &quot;Add staff member&quot; to register a new record.
                  </td>
                </tr>
              ) : (
                paginatedStaff.map((member) => (
                  <tr key={member.id} className="hover:bg-[#F5F8F7]/70 transition-colors">
                    <td className="py-4 px-5 text-[#6B7280] font-medium text-[12px]">
                      {member.id}
                    </td>
                    <td className="py-4 px-5 font-semibold text-[#111827]">
                      {member.full_name}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {member.role}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {member.assigned_class || '—'}
                    </td>
                    <td className="py-4 px-5 text-[#374151] font-medium">
                      {member.contact}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                          member.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : member.status === 'On leave'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-[#6B7280]'
                        }`}
                      >
                        {member.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedMember(member)}
                        className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#187055] hover:text-[#145C46] transition-colors"
                      >
                        Manage
                        <span className="text-[12px]">&gt;</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="py-3.5 px-5 border-t border-[#E5E7EB] flex items-center justify-between text-[12px] font-medium text-[#6B7280]">
          <span>Showing {filteredStaff.length} records</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] disabled:opacity-50 text-[12px] font-semibold transition-colors"
            >
              Previous
            </button>
            <span className="px-2 text-[#374151]">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] disabled:opacity-50 text-[12px] font-semibold transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Audit Alert */}
      <div className="flex items-center gap-4 p-5 rounded-[16px] bg-white border border-[#D8E4DF]">
        <div className="text-[#187055] shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-[16px] font-semibold text-[#111827] leading-tight">
            Administrative access active
          </h4>
          <p className="text-[12px] sm:text-[14px] font-normal text-[#6B7280] mt-0.5">
            Staff records are persisted directly in the Supabase directory.
          </p>
        </div>
      </div>

      {/* Add Staff Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div
            className="absolute inset-0 bg-[#082F27]/60 backdrop-blur-sm transition-opacity"
            onClick={closeAddStaffModal}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-staff-title"
            className="relative bg-white rounded-[16px] border border-[#D8E4DF] w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="px-6 pt-6 pb-4 border-b border-[#E5E7EB]">
              <button
                type="button"
                aria-label="Close modal"
                onClick={closeAddStaffModal}
                className="absolute top-6 right-6 p-1.5 bg-[#F5F8F7] hover:bg-[#E8F0EC] text-[#082F27] rounded-[12px] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <p className="text-[12px] font-medium tracking-widest uppercase text-[#187055] mb-1">
                ADMIN PORTAL
              </p>
              <h3 id="add-staff-title" className="text-2xl font-semibold text-[#111827]">
                Add Staff Member
              </h3>
              <p className="text-[14px] text-[#6B7280] mt-1">
                Complete the details below to continue.
              </p>
            </div>

            {credentials ? (
              <div className="space-y-4 px-6 py-5">
                <div>
                  <h4 className="text-[16px] font-semibold text-[#082F27]">Staff account created</h4>
                  <p className="mt-1 text-[13px] text-[#6B7280]">Share these sign-in details securely with the staff member.</p>
                </div>
                <AccountCredentialsSummary
                  email={credentials.email}
                  temporaryPassword={credentials.temporaryPassword}
                  buttonLabel="Copy"
                />
                <button
                  type="button"
                  onClick={closeAddStaffModal}
                  className="w-full rounded-[12px] border border-[#B8D3C8] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#082F27] hover:bg-[#F5F8F7]"
                >
                  Done
                </button>
              </div>
            ) : (
            <form onSubmit={handleAddStaff} className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dilani Fernando"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] placeholder:text-[#9CA3AF]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="staff@example.com"
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] placeholder:text-[#9CA3AF]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Temporary Password
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      minLength={8}
                      value={formData.temporary_password}
                      onChange={(e) => setFormData({ ...formData, temporary_password: e.target.value })}
                      className="min-w-0 flex-1 px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151]"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, temporary_password: generateTemporaryPassword() })}
                      className="shrink-0 rounded-[12px] border border-[#B8D3C8] px-3 text-[12px] font-semibold text-[#082F27] hover:bg-[#F5F8F7]"
                    >
                      Generate
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Role
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white text-[#374151]"
                  >
                    <option value="Class Teacher">Class Teacher</option>
                    <option value="Teaching Assistant">Teaching Assistant</option>
                    <option value="Administrator">Administrator</option>
                    <option value="Support Staff">Support Staff</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                    Assigned Class
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bright Beginners"
                    value={formData.assigned_class}
                    onChange={(e) => setFormData({ ...formData, assigned_class: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] placeholder:text-[#9CA3AF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                  Contact Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 077 234 5678"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] text-[#374151] placeholder:text-[#9CA3AF]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as StaffStatus })}
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white text-[#374151]"
                >
                  <option value="Active">Active</option>
                  <option value="On leave">On leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="pt-4 mt-2 border-t border-[#E5E7EB] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeAddStaffModal}
                  className="px-5 py-2.5 bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors disabled:opacity-60"
                >
                  {isPending ? 'Saving...' : 'Save staff member'}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {/* Manage Staff Modal */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#082F27]/60 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="manage-staff-title"
            className="bg-white rounded-[16px] border border-[#D8E4DF] w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] font-medium text-[#6B7280]">{selectedMember.id}</p>
                <h3 id="manage-staff-title" className="text-xl font-semibold text-[#111827]">
                  {selectedMember.full_name}
                </h3>
                <p className="text-[13px] text-[#6B7280]">{selectedMember.role}</p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setConfirmDeleteId(null);
                  setSelectedMember(null);
                }}
                className="p-1.5 rounded-[12px] bg-[#F5F8F7] text-[#082F27]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-[14px] rounded-[12px] bg-[#F5F8F7] p-4 border border-[#D8E4DF]">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Assigned Class</span>
                <span className="font-medium text-[#111827]">{selectedMember.assigned_class || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Contact</span>
                <span className="font-medium text-[#111827]">{selectedMember.contact}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Auth Linked</span>
                <span className="font-medium text-[#111827]">
                  {selectedMember.profile_id ? 'Linked' : 'Not linked'}
                </span>
              </div>
            </div>

            <div>
              <p className="text-[12px] font-medium text-[#6B7280] mb-2">Update status</p>
              <div className="grid grid-cols-3 gap-2">
                {(['Active', 'On leave', 'Inactive'] as StaffStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleStatusChange(selectedMember.id, st)}
                    className={`py-2 px-3 rounded-[10px] text-[13px] font-semibold border transition-colors ${
                      selectedMember.status === st
                        ? 'bg-[#187055] border-[#187055] text-white'
                        : 'bg-white border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <div className="pt-3 border-t border-[#E5E7EB]">
              {confirmDeleteId === selectedMember.id ? (
                <div className="space-y-2.5 rounded-[12px] bg-red-50 p-3.5 border border-red-200">
                  <p className="text-[12px] font-medium text-red-800">
                    Permanently remove <span className="font-semibold">{selectedMember.full_name}</span> ({selectedMember.id}) from the staff directory?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setConfirmDeleteId(null)}
                      className="flex-1 py-2 px-3 rounded-[10px] text-[12px] font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Keep member
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDeleteStaff(selectedMember.id)}
                      className="flex-1 py-2 px-3 rounded-[10px] text-[12px] font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-50"
                    >
                      {isPending ? 'Deleting...' : 'Confirm delete'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setConfirmDeleteId(selectedMember.id)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[10px] text-[13px] font-semibold border border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100 transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete staff member
                </button>
              )}
            </div>


          </div>
        </div>
      )}
    </div>
  );
}
