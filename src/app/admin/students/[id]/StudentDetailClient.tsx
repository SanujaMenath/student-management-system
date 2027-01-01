'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, Save } from 'lucide-react';
import {
  deleteStudent,
  updateStudent,
  type StudentRecord,
} from '@/actions/students';

interface StudentDetailClientProps {
  student: StudentRecord;
  classes: { id: number; name: string }[];
  parents: { id: string; full_name: string; email: string }[];
}

export default function StudentDetailClient({
  student,
  classes,
  parents,
}: StudentDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateStudent(student.id, formData);
      if (res?.error) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setFeedback({ type: 'success', text: 'Student record updated.' });
      router.refresh();
    });
  };

  const handleDelete = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteStudent(student.id);
      if (res?.error) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      router.push('/admin/students');
      router.refresh();
    });
  };

  return (
    <div className="bg-white rounded-[16px] border border-[#D8E4DF] p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-widest text-[#6B7280]">
            {student.admission_number}
          </p>
          <h1 className="text-2xl font-semibold text-[#082F27] mt-1">
            {student.first_name} {student.last_name}
          </h1>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-[13px] font-semibold disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          Delete student
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`p-3 rounded-[12px] text-[13px] font-medium border ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleUpdate} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              First Name *
            </label>
            <input
              type="text"
              name="first_name"
              defaultValue={student.first_name}
              required
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              Last Name *
            </label>
            <input
              type="text"
              name="last_name"
              defaultValue={student.last_name}
              required
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              Date of Birth *
            </label>
            <input
              type="date"
              name="date_of_birth"
              defaultValue={student.date_of_birth}
              required
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              Gender *
            </label>
            <select
              name="gender"
              defaultValue={student.gender}
              required
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              Status
            </label>
            <select
              name="status"
              defaultValue={student.status}
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white"
            >
              <option value="Active">Active</option>
              <option value="Needs attention">Needs attention</option>
              <option value="Inactive">Inactive</option>
              <option value="Graduated">Graduated</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              Assigned Class
            </label>
            <select
              name="class_id"
              defaultValue={student.class_id ? String(student.class_id) : ''}
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white"
            >
              <option value="">Unassigned</option>
              {classes.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              Linked Parent Account
            </label>
            <select
              name="parent_id"
              defaultValue={student.parent_id ?? ''}
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF] bg-white"
            >
              <option value="">Unlinked</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} ({p.email})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              Emergency Contact *
            </label>
            <input
              type="text"
              name="emergency_contact"
              defaultValue={student.emergency_contact}
              required
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              Blood Group
            </label>
            <input
              type="text"
              name="blood_group"
              defaultValue={student.blood_group ?? ''}
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">
              Allergies
            </label>
            <input
              type="text"
              name="allergies"
              defaultValue={student.allergies ?? ''}
              className="w-full px-3.5 py-2.5 text-[14px] rounded-[12px] border border-[#D8E4DF]"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E7EB] flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {isPending ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
