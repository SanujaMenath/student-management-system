'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
<<<<<<< HEAD
import { DoorOpen, GraduationCap, Plus, Search, Trash2, UserRound, Users, X, Clock } from 'lucide-react';
import { createClass, getClassOverview, getTeacherOptions, updateClass } from '@/actions/classes';
import { deleteClass } from '@/actions/class-delete';
=======
import { DoorOpen, GraduationCap, Plus, Search, UserRound, Users, X, Clock } from 'lucide-react';
import { createClass, getClassOverview, getTeacherOptions, updateClass } from '@/actions/classes';
>>>>>>> dev

interface ClassItem {
  id: number;
  name: string;
  ageGroup: string;
  room: string;
  teacher: string;
  teacherId: string | null;
  enrolled: number;
  capacity: number;
  schedule: string;
  color: string;
}

const palette = ['bg-[#187055]', 'bg-[#D28A20]', 'bg-[#4E7D9A]', 'bg-[#7D4E9A]', 'bg-[#A03C3C]'];

export default function AdminClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; full_name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ClassItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
<<<<<<< HEAD
  const [deleting, setDeleting] = useState<ClassItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
=======
>>>>>>> dev
  const [isPending, startTransition] = useTransition();

  const load = async () => {
    const rows = await getClassOverview();
    setClasses(
      rows.map((c, i) => ({
        id: c.id,
        name: c.name,
        ageGroup: c.age_group ?? '—',
        room: c.room_number ?? '—',
        teacher: c.teacher?.full_name ?? 'Unassigned',
        teacherId: c.teacher_id,
        enrolled: c.students?.[0]?.count ?? 0,
        capacity: c.capacity,
        schedule: c.schedule ?? '—',
        color: palette[i % palette.length],
      }))
    );
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    Promise.all([getClassOverview(), getTeacherOptions()]).then(([rows, teacherRows]) => {
      if (!active) return;
      setClasses(
        rows.map((c, i) => ({
          id: c.id,
          name: c.name,
          ageGroup: c.age_group ?? '—',
          room: c.room_number ?? '—',
          teacher: c.teacher?.full_name ?? 'Unassigned',
          teacherId: c.teacher_id,
          enrolled: c.students?.[0]?.count ?? 0,
          capacity: c.capacity,
          schedule: c.schedule ?? '—',
          color: palette[i % palette.length],
        }))
      );
      setTeachers(teacherRows);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.teacher.toLowerCase().includes(q) ||
        c.room.toLowerCase().includes(q)
    );
  }, [classes, search]);

  const totalEnrolled = classes.reduce((s, c) => s + c.enrolled, 0);
  const totalCapacity = classes.reduce((s, c) => s + c.capacity, 0);

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setShowModal(true);
  };

  const openEdit = (c: ClassItem) => {
    setEditing(c);
    setFormError(null);
    setShowModal(true);
  };

<<<<<<< HEAD
  const openDelete = (c: ClassItem) => {
    setDeleting(c);
    setDeleteError(null);
  };

  const handleDelete = () => {
    if (!deleting) return;
    setDeleteError(null);
    startTransition(async () => {
      const res = await deleteClass(deleting.id);
      if (res?.error) {
        setDeleteError(res.error);
        return;
      }
      setDeleting(null);
      await load();
    });
  };

=======
>>>>>>> dev
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = editing ? await updateClass(editing.id, fd) : await createClass(fd);
      if (res?.error) {
        setFormError(res.error);
        return;
      }
      setShowModal(false);
      await load();
    });
  };

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      {/* Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight">Classes</h2>
          <p className="mt-1 text-[14px] text-[#6B7280]">Manage classrooms, teachers and enrolment capacity.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add class
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Active classes', value: classes.length, icon: DoorOpen },
          { label: 'Students enrolled', value: totalEnrolled, icon: GraduationCap },
          { label: 'Seats available', value: Math.max(totalCapacity - totalEnrolled, 0), icon: Users },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-[16px] border border-[#D8E4DF] bg-white p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[#187055]">
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-2xl font-semibold text-[#111827]">{s.value}</div>
              <p className="text-[12px] font-medium text-[#6B7280]">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative w-full max-w-[512px]">
        <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by class, teacher or room..."
          className="w-full rounded-[12px] border border-[#D8E4DF] bg-white py-3 pl-11 pr-4 text-[14px] text-[#374151] placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
        />
      </div>

      {/* Class cards */}
      {loading ? (
        <div className="rounded-[16px] border border-[#D8E4DF] bg-white p-5 text-center text-[14px] text-[#6B7280]">
          Loading classes...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-[#B8D3C8] bg-white p-5 text-center text-[14px] text-[#6B7280]">
          {classes.length === 0 ? 'No classes yet. Click "Add class" to create one.' : 'No classes match your search.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => {
            const pct = c.capacity > 0 ? Math.min(100, Math.round((c.enrolled / c.capacity) * 100)) : 0;
            const full = c.enrolled >= c.capacity;
            return (
              <article
                key={c.id}
                className="flex flex-col gap-4 rounded-[16px] border border-[#D8E4DF] bg-white p-5 transition-colors hover:border-[#B8D3C8]"
              >
                <div className="flex items-start gap-3">
                  <div className={`h-12 w-1.5 shrink-0 rounded-full ${c.color}`} />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[16px] font-semibold text-[#111827]">{c.name}</h3>
                    <p className="mt-0.5 text-[12px] sm:text-[14px] font-normal text-[#6B7280]">{c.ageGroup}</p>
                  </div>
                  <span className="rounded-full bg-[#F5F8F7] border border-[#D8E4DF] px-2.5 py-1 text-[12px] font-medium text-[#082F27]">{c.room}</span>
                </div>

                <div className="space-y-2 text-[14px] text-[#374151]">
                  <div className="flex items-center gap-2">
                    <UserRound className="h-4 w-4 text-[#6B7280]" />
                    <span>{c.teacher}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#6B7280]" />
                    <span>{c.schedule}</span>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[12px] font-medium">
                    <span className="text-[#374151]">
                      {c.enrolled} / {c.capacity} students
                    </span>
                    <span className={full ? 'font-semibold text-[#EF4444]' : 'text-[#6B7280]'}>{full ? 'Full' : `${pct}%`}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#F5F8F7]">
                    <div className={`h-full rounded-full ${full ? 'bg-[#EF4444]' : 'bg-[#187055]'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="mt-auto flex gap-2 pt-1">
                  <Link
                    href={`/admin/students?classId=${c.id}`}
                    className="flex-1 text-center bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] py-2 transition-colors"
                  >
                    View students
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="flex-1 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] py-2 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${c.name}`}
                    title="Delete class"
                    onClick={() => openDelete(c)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-red-200 bg-white text-red-600 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / edit modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F27]/60 backdrop-blur-sm p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[16px] border border-[#D8E4DF] bg-white p-6 shadow-xl sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-2xl font-semibold text-[#111827]">{editing ? 'Edit class' : 'Add new class'}</h3>
              <button type="button" aria-label="Close" onClick={() => setShowModal(false)} className="rounded-[12px] p-2 bg-[#F5F8F7] text-[#082F27] hover:bg-[#E8F0EC] transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form key={editing?.id ?? 'new'} onSubmit={handleSubmit} className="space-y-4">
              {[
                { name: 'name', label: 'Class name', placeholder: 'e.g. Bright Beginners', required: true, value: editing?.name },
                { name: 'ageGroup', label: 'Age group', placeholder: 'e.g. 3 – 4 years', required: true, value: editing?.ageGroup },
                { name: 'room', label: 'Room', placeholder: 'e.g. Room 05', required: true, value: editing?.room },
                { name: 'schedule', label: 'Schedule', placeholder: '8:00 AM – 12:00 PM', required: false, value: editing?.schedule },
              ].map((f) => (
                <div key={f.name}>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#374151]">{f.label}</label>
                  <input
                    name={f.name}
                    required={f.required}
                    placeholder={f.placeholder}
                    defaultValue={f.value && f.value !== '—' ? f.value : ''}
                    className="w-full rounded-[12px] border border-[#D8E4DF] px-3.5 py-2.5 text-[14px] text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
                  />
                </div>
              ))}

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#374151]">Class teacher</label>
                <select
                  name="teacherId"
                  defaultValue={editing?.teacherId ?? ''}
                  className="w-full rounded-[12px] border border-[#D8E4DF] bg-white px-3.5 py-2.5 text-[14px] text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
                >
                  <option value="">Unassigned</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#374151]">Capacity</label>
                <input
                  type="number"
                  name="capacity"
                  min={1}
                  defaultValue={editing?.capacity ?? 20}
                  required
                  className="w-full rounded-[12px] border border-[#D8E4DF] px-3.5 py-2.5 text-[14px] text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#187055]/20 focus:border-[#187055]"
                />
              </div>

              {formError && <p className="rounded-[12px] border border-red-200 bg-red-50 p-3 text-[12px] font-medium text-red-600">{formError}</p>}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-white border border-[#B8D3C8] text-[#082F27] text-[14px] font-semibold rounded-[12px] hover:bg-[#F5F8F7] py-2.5 transition-colors">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold rounded-[12px] py-2.5 transition-colors disabled:opacity-60"
                >
                  {isPending ? 'Saving...' : editing ? 'Save changes' : 'Save class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete confirmation */}
      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082F27]/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[16px] border border-[#D8E4DF] bg-white p-6 shadow-xl sm:p-8">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3 className="text-xl font-semibold text-[#111827]">Delete {deleting.name}?</h3>
            {deleting.enrolled > 0 ? (
              <p className="mt-2 text-[14px] text-[#374151]">
                This class has {deleting.enrolled} student{deleting.enrolled === 1 ? '' : 's'}. Move{' '}
                {deleting.enrolled === 1 ? 'them' : 'them'} to another class before deleting it.
              </p>
            ) : (
              <p className="mt-2 text-[14px] text-[#374151]">
                This permanently removes the class. This cannot be undone.
              </p>
            )}

            {deleteError && (
              <p className="mt-3 rounded-[12px] border border-red-200 bg-red-50 p-3 text-[12px] font-medium text-red-600">
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                disabled={isPending}
                className="flex-1 rounded-[12px] border border-[#B8D3C8] bg-white py-2.5 text-[14px] font-semibold text-[#082F27] transition-colors hover:bg-[#F5F8F7] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending || deleting.enrolled > 0}
                className="flex-1 rounded-[12px] bg-red-600 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {isPending ? 'Deleting...' : 'Delete class'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}