'use client';

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AddStudentModal from '@/components/admin/AddStudentModal';
import {
  Search,
  Filter,
  ChevronDown,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import {
  getStudentsPaginated,
  getClasses,
  getParentOptions,
  StudentRecord,
} from '@/actions/students';

const PAGE_SIZE = 10;

interface ParentOption {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
}

function StudentsContent() {
  const searchParams = useSearchParams();
  const initialClassParam = searchParams.get('classId');
  const initialSearchParam = searchParams.get('search') ?? '';

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [parents, setParents] = useState<ParentOption[]>([]);
  const [searchQuery, setSearchQuery] = useState(initialSearchParam);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearchParam);
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedClassId, setSelectedClassId] = useState<string>(initialClassParam ?? 'All');
  const [showClassFilter, setShowClassFilter] = useState(Boolean(initialClassParam));
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    Promise.all([getClasses(), getParentOptions()]).then(([classData, parentData]) => {
      if (!active) return;
      setClasses(classData);
      setParents(parentData);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) setIsLoading(true);
    });

    getStudentsPaginated({
      search: debouncedSearch || undefined,
      status: selectedStatus !== 'All' ? selectedStatus : undefined,
      classId: selectedClassId !== 'All' ? Number(selectedClassId) : undefined,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (!active) return;
        setStudents(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .catch((err) => {
        console.error('Failed to load students data:', err);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, selectedStatus, selectedClassId, page]);

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      {/* Page Title & Add Student Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
            ADMINISTRATOR CONSOLE
          </p>
          <h1 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
            Students
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-0.5">
            Manage student profiles, guardians, class placements, and status.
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
        <div className="p-5 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative flex-1 w-full">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, admission ID, or contact..."
                aria-label="Search students"
                className="w-full pl-11 pr-4 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative">
                <select
                  aria-label="Filter by status"
                  value={selectedStatus}
                  onChange={(e) => {
                    setSelectedStatus(e.target.value);
                    setPage(1);
                  }}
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
                onClick={() => setShowClassFilter((prev) => !prev)}
                aria-expanded={showClassFilter}
                className={`inline-flex items-center gap-2 px-4 py-2.5 border text-[14px] font-semibold rounded-[12px] transition-colors ${
                  showClassFilter || selectedClassId !== 'All'
                    ? 'bg-[#187055] border-[#187055] text-white'
                    : 'bg-white border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]'
                }`}
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
            </div>
          </div>

          {showClassFilter && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E5E7EB]">
              <label htmlFor="student-class-filter" className="text-[12px] font-semibold text-[#6B7280]">
                Class:
              </label>
              <select
                id="student-class-filter"
                value={selectedClassId}
                onChange={(e) => {
                  setSelectedClassId(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-1.5 text-[13px] rounded-[10px] border border-[#D8E4DF] bg-white text-[#374151]"
              >
                <option value="All">All classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
              {(selectedClassId !== 'All' || selectedStatus !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedClassId('All');
                    setSelectedStatus('All');
                    setSearchQuery('');
                    setPage(1);
                  }}
                  className="text-[12px] font-semibold text-[#187055] hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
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
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    No students currently found. Click &quot;Add student&quot; to register a record.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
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
                      {s.parent?.full_name || 'Unlinked'}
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
        <div className="py-3.5 px-5 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3 text-[12px] font-medium text-[#6B7280]">
          <span>
            {total === 0
              ? 'Showing 0 records'
              : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total} records`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-[12px] bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7] disabled:opacity-50 text-[12px] font-semibold transition-colors"
            >
              Previous
            </button>
            <span className="px-2 text-[#374151]">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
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
            Student enrollment changes are protected by role-based access control.
          </p>
        </div>
      </div>

      {/* Modal Component */}
      <AddStudentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        classes={classes}
        parents={parents}
        onStudentAdded={(newStudent) => {
          setStudents((prev) => [newStudent, ...prev].slice(0, PAGE_SIZE));
          setTotal((t) => t + 1);
          void getParentOptions().then(setParents);
        }}
      />
    </div>
  );
}

export default function StudentsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-[14px] text-[#6B7280]">Loading students...</div>
      }
    >
      <StudentsContent />
    </Suspense>
  );
}
