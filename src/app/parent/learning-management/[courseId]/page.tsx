
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMyChildrenForLearning } from '@/actions/children';
import { getParentLearningMaterials } from '@/actions/learning-materials';
import {
  getParentLearningCourseSlug,
  getParentLearningCourseSubject,
} from '@/lib/parent-learning-slugs';
import { ArrowLeft } from 'lucide-react';
import { ParentCourseMaterials } from './ParentCourseMaterials';

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ child?: string }>;
}) {
  const { courseId } = await params;
  const { child: childId } = await searchParams;
  const childrenResult = await getMyChildrenForLearning();

  if (!childrenResult.success) {
    notFound();
  }

  const child =
    childrenResult.children.find((item) => item.id === childId) ??
    childrenResult.children[0];

  if (!child) {
    notFound();
  }

  const materialsResult = await getParentLearningMaterials(child.id);

  if (!materialsResult.success) {
    notFound();
  }

  const availableSubjects = Array.from(
    new Set(
      materialsResult.materials
        .map((material) => material.subject.trim())
        .filter(Boolean)
    )
  );
  const subject = getParentLearningCourseSubject(courseId, availableSubjects);

  if (!subject) {
    notFound();
  }

  const courseSlug = getParentLearningCourseSlug(subject);
  const courseMaterials = materialsResult.materials.filter(
    (material) =>
      getParentLearningCourseSlug(material.subject) === courseSlug
  );

  if (courseMaterials.length === 0) {
    notFound();
  }

  return (
    <div className="space-y-7 text-slate-900">

      {/* Back Navigation */}
      <Link
        href={
          childId
            ? `/parent/learning-management?child=${encodeURIComponent(child.id)}`
            : '/parent/learning-management'
        }
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#14533E] transition hover:text-[#0e3b2e]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to courses
      </Link>


      {/* Course Materials */}
      <section className="space-y-4">

        <div>
          <h1 className="text-lg font-bold">{subject}</h1>
          <p className="mt-1 text-xs text-slate-500">
            Browse the learning resources and activities uploaded for this course.
          </p>
        </div>


        <ParentCourseMaterials materials={courseMaterials} />
      </section>
    </div>
  );
}
