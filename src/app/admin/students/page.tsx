'use client';

import { useState, useEffect, useMemo } from 'react';
import AddStudentModal from '@/components/admin/AddStudentModal';
import Link from 'next/link';
import {
  Search,
  Filter,
  ChevronDown,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import {
  getStudents,
  getClasses,
  StudentRecord,
} from '@/actions/students';

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch real Supabase data on mount
  useEffect(() => {
    async function loadData() {
      try {
        setIsLoading(true);
        const [studentData, classData] = await Promise.all([
          getStudents(),
          getClasses(),
        ]);
        setStudents(studentData || []);
        setClasses(classData || []);
      } catch (err) {
        console.error('Failed to load students data:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredStudents = useMemo(() => {
    if (!Array.isArray(students)) return [];

    return students.filter((s) => {
      const firstName = s.first_name || '';
      const lastName = s.last_name || '';
      const fullName = `${firstName} ${lastName}`.toLowerCase();
      const admissionNum = (s.admission_number || '').toLowerCase();
      const className = (s.classes?.name || '').toLowerCase();
      const contact = (s.emergency_contact || '').toLowerCase();
      const parentName = (s.parent?.full_name || '').toLowerCase();
      const q = searchQuery.toLowerCase().trim();

      const matchesSearch =
        q === '' ||
        fullName.includes(q) ||
        admissionNum.includes(q) ||
        className.includes(q) ||
        contact.includes(q) ||
        parentName.includes(q);

      const matchesStatus =
        selectedStatus === 'All' || s.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [students, searchQuery, selectedStatus]);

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

      {/* Page Title & Add Student Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827] tracking-tight">
            Students
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-0.5">
            Manage student profiles, guardians, attendance and learning progress.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
        >
          Add student
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Main Student Data Table Card */}
      <div className="bg-white rounded-[16px] border border-[#D8E4DF] overflow-hidden">
        {/* Search & Filters Bar */}
        <div className="p-5 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search students..."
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
                <option value="Needs attention">Needs attention</option>
                <option value="Inactive">Inactive</option>
                <option value="Graduated">Graduated</option>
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

        {/* Student Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-t border-b border-[#E5E7EB] text-[12px] font-medium text-[#6B7280] uppercase tracking-wider bg-[#F5F8F7]/60">
                <th className="py-3 px-5">STUDENT ID</th>
                <th className="py-3 px-5">STUDENT NAME</th>
                <th className="py-3 px-5">CLASS</th>
                <th className="py-3 px-5">PARENT / GUARDIAN</th>
                <th className="py-3 px-5">EMERGENCY CONTACT</th>
                <th className="py-3 px-5">STATUS</th>
                <th className="py-3 px-5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-[14px]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    Loading student records...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    No students currently found. Click &quot;Add student&quot; to register your first record.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F5F8F7]/70 transition-colors">
                    <td className="py-4 px-5 text-[#6B7280] font-medium text-[12px]">
                      {s.admission_number}
                    </td>
                    <td className="py-4 px-5 font-semibold text-[#111827]">
                      {s.first_name} {s.last_name}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {s.classes?.name || 'Unassigned'}
                    </td>
                    <td className="py-4 px-5 text-[#374151]">
                      {s.parent?.full_name || 'Guardian'}
                    </td>
                    <td className="py-4 px-5 text-[#374151] font-medium">
                      {s.emergency_contact}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                          s.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : s.status === 'Needs attention'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-[#6B7280]'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <Link
                        href={`/admin/students/${s.id}`}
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
          <span>Showing {filteredStudents.length} records</span>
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
            Changes to students are recorded in the system audit log.
          </p>
        </div>
      </div>

      {/* Modal Component */}
      <AddStudentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        classes={classes}
        onStudentAdded={(newStudent) =>
          setStudents((prev) => [newStudent, ...prev])
        }
      />
    </div>
  );
}