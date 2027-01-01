import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  getClasses,
  getParentOptions,
  getStudentById,
} from '@/actions/students';
import StudentDetailClient from './StudentDetailClient';

export default async function AdminStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [student, classes, parents] = await Promise.all([
    getStudentById(id),
    getClasses(),
    getParentOptions(),
  ]);

  if (!student) {
    notFound();
  }

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      <Link
        href="/admin/students"
        className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#187055] hover:text-[#145C46]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to students
      </Link>

      <StudentDetailClient
        student={student}
        classes={classes}
        parents={parents}
      />
    </div>
  );
}
