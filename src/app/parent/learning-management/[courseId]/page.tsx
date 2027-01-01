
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
    <div className="space-y-6 font-sans text-[#374151]">

      {/* Back Navigation */}
      <Link
        href="/parent/learning-management"
        className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#187055] transition-colors hover:text-[#145C46]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to courses
      </Link>


      {/* Course Materials */}
      <section className="space-y-4">

        <div>
          <h3 className="text-2xl font-semibold text-[#111827]">{course.courseName}</h3>
          <p className="mt-1 text-[14px] text-[#6B7280]">
            Browse the learning resources and activities uploaded for this course.
          </p>
        </div>


        {/* Learning Materials */}
        <div className="space-y-4">

          {course.materials.map((material) => {
            const Icon = materialIcons[material.type] || FileText;

            return (
              <details
                key={material.id}
                className="group overflow-hidden rounded-[16px] border border-[#D8E4DF] bg-white"
              >

                <summary className="flex cursor-pointer list-none items-center gap-4 p-5 transition-colors hover:bg-[#F5F8F7]">

                  {/* Material Icon */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[#187055]">
                    <Icon className="h-5 w-5" />
                  </div>

                  {/* Material Information */}
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[16px] font-semibold text-[#111827]">
                      {material.title}
                    </h4>

                    <p className="mt-0.5 text-[12px] sm:text-[14px] font-normal text-[#6B7280]">
                      {material.description}
                    </p>
                  </div>

                  <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7280] transition group-open:rotate-180" />

                </summary>

                {/* Expanded Material Details */}
                <div className="border-t border-slate-100 bg-[#FAFBFA] px-5 py-4">

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        {material.title}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                        <span>{material.type}</span>
                        <span>•</span>
                        <span>Added {material.date}</span>
                      </div>
                    </div>


                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    {material.description}
                  </p>

                  <p className="mt-3 text-[11px] text-slate-400">
                    No file attached yet.
                  </p>

                </div>

              </details>
            );
          })}

        </div>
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
