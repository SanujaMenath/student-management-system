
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
    return (
      <LearningCourseEmptyState
        title="Unable to load learning details"
        message={childrenResult.error}
        backHref="/parent/learning-management"
      />
    );
  }

  if (childrenResult.children.length === 0) {
    return (
      <LearningCourseEmptyState
        title="No children linked"
        message="There are no children linked to your parent account yet."
        backHref="/parent/learning-management"
      />
    );
  }

  const child = childId
    ? childrenResult.children.find((item) => item.id === childId)
    : childrenResult.children[0];

  if (!child) {
    notFound();
  }

  if (child.class_id === null) {
    return (
      <LearningCourseEmptyState
        title="No class assigned"
        message={`${child.first_name} ${child.last_name} does not have an assigned class yet.`}
        backHref={`/parent/learning-management?child=${encodeURIComponent(child.id)}`}
      />
    );
  }

  const materialsResult = await getParentLearningMaterials(child.id);

  if (!materialsResult.success) {
    return (
      <LearningCourseEmptyState
        title="Unable to load course materials"
        message={materialsResult.error}
        backHref={`/parent/learning-management?child=${encodeURIComponent(child.id)}`}
      />
    );
  }

  if (materialsResult.materials.length === 0) {
    return (
      <LearningCourseEmptyState
        title="No learning materials"
        message={`No learning materials have been shared with ${child.first_name} ${child.last_name}'s class yet.`}
        backHref={`/parent/learning-management?child=${encodeURIComponent(child.id)}`}
      />
    );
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

function LearningCourseEmptyState({
  title,
  message,
  backHref,
}: {
  title: string;
  message: string;
  backHref: string;
}) {
  return (
    <div className="space-y-5">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#14533E] transition hover:text-[#0e3b2e]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to courses
      </Link>
      <div
        role="status"
        className="rounded-2xl border border-dashed border-[#B8D3C8] bg-white px-6 py-10 text-center"
      >
        <h1 className="text-lg font-bold text-[#082F27]">{title}</h1>
        <p className="mx-auto mt-2 max-w-md text-xs text-slate-500">{message}</p>
      </div>
    </div>
  );
}
