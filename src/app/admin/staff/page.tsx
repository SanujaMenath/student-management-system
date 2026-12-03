'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  Search, 
  Filter, 
  ChevronDown, 
  ArrowRight, 
  ShieldCheck, 
  X 
} from 'lucide-react';

export type StaffStatus = 'Active' | 'On leave' | 'Inactive';

export interface StaffItem {
  id: string;
  name: string;
  role: string;
  assignedClass: string;
  contact: string;
  status: StaffStatus;
}

const initialStaff: StaffItem[] = [
  {
    id: 'STF-018',
    name: 'Dilani Fernando',
    role: 'Class Teacher',
    assignedClass: 'Bright Beginners',
    contact: '077 234 5678',
    status: 'Active',
  },
  {
    id: 'STF-014',
    name: 'Madhavi Silva',
    role: 'Class Teacher',
    assignedClass: 'Little Explorers',
    contact: '071 455 8920',
    status: 'Active',
  },
  {
    id: 'STF-011',
    name: 'Sachini Perera',
    role: 'Teaching Assistant',
    assignedClass: 'School Ready',
    contact: '076 381 4421',
    status: 'Active',
  },
  {
    id: 'STF-006',
    name: 'Ruwan Jayasena',
    role: 'Administrator',
    assignedClass: '—',
    contact: '075 229 1840',
    status: 'On leave',
  },
];

export default function AdminStaffPage() {
  const [staffList, setStaffList] = useState<StaffItem[]>(initialStaff);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State for "Add Staff Member"
  const [formData, setFormData] = useState({
    name: '',
    role: 'Class Teacher',
    assignedClass: '',
    contact: '',
    status: 'Active' as StaffStatus,
  });

  // Filter logic
  const filteredStaff = useMemo(() => {
    return staffList.filter((member) => {
      const q = searchQuery.toLowerCase().trim();
      
      const matchesSearch = 
        q === '' ||
        member.name.toLowerCase().includes(q) ||
        member.id.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q) ||
        member.assignedClass.toLowerCase().includes(q) ||
        member.contact.includes(q);

      const matchesStatus = 
        selectedStatus === 'All' || member.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [staffList, searchQuery, selectedStatus]);

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.contact) return;

    const newId = `STF-0${19 + staffList.length}`;
    const newMember: StaffItem = {
      id: newId,
      name: formData.name,
      role: formData.role,
      assignedClass: formData.assignedClass.trim() || '—',
      contact: formData.contact,
      status: formData.status,
    };

    setStaffList([newMember, ...staffList]);
    setIsModalOpen(false);
    setFormData({
      name: '',
      role: 'Class Teacher',
      assignedClass: '',
      contact: '',
      status: 'Active',
    });
  };

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      {/* Header Greeting & Context */}
      <div>
        <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
          ADMINISTRATOR CONSOLE
        </p>
        <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
          Good morning, Nadeesha
        </h2>
        <p className="text-[14px] text-[#6B7280] mt-1">
          Here&apos;s what is happening across Handahamy today.
        </p>
      </div>

      {/* Page Title & Add Staff Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827] tracking-tight">
            Staff
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-0.5">
            Manage staff profiles, roles, class assignments and schedules.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
        >
          Add staff member
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Main Staff Data Table Card */}
      <div className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
        {/* Search & Filters Bar */}
        <div className="p-5 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search staff..."
              className="w-full pl-11 pr-4 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="appearance-none pl-4 pr-9 py-2.5 text-[14px] font-semibold rounded-[12px] border border-[#B8D3C8] bg-white text-[#082F27] hover:bg-[#F5F8F7] transition-colors focus:outline-none focus:ring-2 focus:ring-[#187055]/20"
              >
                <option value="All">All statuses</option>
                <option value="Active">Active</option>
                <option value="On leave">On leave</option>
                <option value="Inactive">Inactive</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
            </div>

            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] transition-colors"
            >
              <Filter className="w-4 h-4 text-[#082F27]" />
              Filters
            </button>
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
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    No staff members currently found. Click &quot;Add staff member&quot; to register a new record.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((member) => (
                  <tr key={member.id} className="hover:bg-[#F5F8F7]/70 transition-colors">
                    <td className="py-4 px-5 text-[#6B7280] font-medium text-[12px]">
                      {member.id}
                    </td>
                    <td className="py-4 px-5 font-semibold text-[#111827]">
                      {member.name}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {member.role}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {member.assignedClass}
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
                      <Link
                        href={`/admin/staff/${member.id}`}
                        className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#187055] hover:text-[#145C46] transition-colors"
                      >
                        View
                        <span className="text-[12px]">&gt;</span>
                      </Link>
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
              className="px-3 py-1.5 rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] disabled:opacity-50 text-[12px] font-semibold transition-colors"
              disabled
            >
              Previous
            </button>
            <button
              type="button"
              className="w-7 h-7 rounded-[12px] bg-[#187055] text-white font-semibold text-[12px] flex items-center justify-center"
            >
              1
            </button>
            <button
              type="button"
              className="w-7 h-7 rounded-[12px] hover:bg-[#F5F8F7] text-[#374151] text-[12px] font-medium flex items-center justify-center"
            >
              2
            </button>
            <button
              type="button"
              className="px-3 py-1.5 rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] text-[12px] font-semibold transition-colors"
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
            Changes to staff are recorded in the system audit log.
          </p>
        </div>
      </div>

      {/* Add Staff Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div 
            className="absolute inset-0 bg-[#082F27]/60 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative bg-white rounded-[16px] border border-[#D8E4DF] w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            <div className="px-6 pt-6 pb-4 border-b border-[#E5E7EB]">
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 p-1.5 bg-[#F5F8F7] hover:bg-[#E8F0EC] text-[#082F27] rounded-[12px] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              
              <p className="text-[12px] font-medium tracking-widest uppercase text-[#187055] mb-1">
                ADMIN PORTAL
              </p>
              <h3 className="text-2xl font-semibold text-[#111827]">Add Staff Member</h3>
              <p className="text-[14px] text-[#6B7280] mt-1">Complete the details below to continue.</p>
            </div>

            <form onSubmit={handleAddStaff} className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dilani Fernando"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] placeholder:text-[#9CA3AF] transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] transition-all"
                  >
                    <option value="Class Teacher">Class Teacher</option>
                    <option value="Teaching Assistant">Teaching Assistant</option>
                    <option value="Administrator">Administrator</option>
                    <option value="Support Staff">Support Staff</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Assigned Class</label>
                  <input
                    type="text"
                    placeholder="e.g. Bright Beginners"
                    value={formData.assignedClass}
                    onChange={(e) => setFormData({ ...formData, assignedClass: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] placeholder:text-[#9CA3AF] transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Contact Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 077 234 5678"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] placeholder:text-[#9CA3AF] transition-all"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as StaffStatus })}
                  className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055] text-[#374151] transition-all"
                >
                  <option value="Active">Active</option>
                  <option value="On leave">On leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="pt-4 mt-2 border-t border-[#E5E7EB] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
                >
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}