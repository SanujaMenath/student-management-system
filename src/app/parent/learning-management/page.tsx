import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getMyChildrenForLearning } from '@/actions/children';
import { getParentLearningMaterials } from '@/actions/learning-materials';
import { getParentLearningCourseSlug } from '@/lib/parent-learning-slugs';
import type {
  ParentLearningCourse,
  ParentLearningMaterial,
} from '@/types/parent-learning-management';

const courseColors = [
  'bg-[#0C4A35]',
  'bg-[#D28A20]',
  'bg-[#4E7D9A]',
  'bg-[#A03C3C]',
  'bg-[#7D4E9A]',
];

export default async function LearningManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string; q?: string }>;
}) {
  const { child: childId, q } = await searchParams;
  const query = q?.trim().toLowerCase() ?? '';
  const childrenResult = await getMyChildrenForLearning();

  if (!childrenResult.success) {
    return (
      <LearningManagementMessage
        title="Unable to load learning management"
        message={childrenResult.error}
        retryHref="/parent/learning-management"
      />
    );
  }

  const child =
    childrenResult.children.find((item) => item.id === childId) ??
    childrenResult.children[0];

  if (!child) {
    return (
      <LearningManagementMessage
        title="No children linked"
        message="There are no children linked to your parent account yet."
      />
    );
  }

  const materialsResult = await getParentLearningMaterials(child.id);

  if (!materialsResult.success) {
    return (
      <LearningManagementMessage
        title="Unable to load learning materials"
        message={materialsResult.error}
        retryHref={`/parent/learning-management?child=${encodeURIComponent(child.id)}`}
      />
    );
  }

  const materialsBySubject = new Map<string, ParentLearningMaterial[]>();

  for (const material of materialsResult.materials) {
    const subject = material.subject.trim();
    if (!subject) continue;
    if (
      query &&
      !subject.toLowerCase().includes(query) &&
      !material.title.toLowerCase().includes(query) &&
      !(material.description?.toLowerCase().includes(query) ?? false) &&
      !material.file_name.toLowerCase().includes(query)
    ) {
      continue;
    }

    const subjectMaterials = materialsBySubject.get(subject) ?? [];
    subjectMaterials.push(material);
    materialsBySubject.set(subject, subjectMaterials);
  }

  const courses: ParentLearningCourse[] = Array.from(
    materialsBySubject,
    ([subject, subjectMaterials]) => ({
      subject,
      materials: subjectMaterials,
    })
  ).sort((a, b) => a.subject.localeCompare(b.subject));

  return (
    <div className="space-y-6 font-sans text-[#374151]">

      {/* Page Heading */}
      <div>
        <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight">
          Learning management
        </h2>
        <p className="mt-1 text-[14px] text-[#6B7280]">
          Follow your child&apos;s learning journey.
        </p>
      </div>

      {/* Course List */}
      <section className="space-y-4">

        <div className="flex items-center justify-between">

          <span className="rounded-full bg-[#F5F8F7] border border-[#D8E4DF] px-3 py-1.5 text-[12px] font-medium text-[#187055]">
            {courses.length} Courses
          </span>
        </div>

        <div className="space-y-4">
          {courses.map((course, index) => {
            const courseSlug = getParentLearningCourseSlug(course.subject);

            return (
              <Link
                key={courseSlug}
                href={`/parent/learning-management/${courseSlug}?child=${encodeURIComponent(child.id)}`}
                className="group flex items-center gap-4 rounded-[16px] border border-[#D8E4DF] bg-white p-5 transition-colors hover:border-[#B8D3C8]"
              >
                <div
                  className={`h-14 w-1.5 shrink-0 rounded-full ${courseColors[index % courseColors.length]}`}
                />
                <div className="min-w-0 flex-1">
                  <h4 className="mt-1 text-[16px] font-semibold text-[#111827]">
                    {course.subject}
                  </h4>
                  <p className="mt-1.5 text-[12px] font-normal text-[#6B7280] sm:text-[14px]">
                    {child.class_name ?? 'Class not assigned'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-[#187055]">
                  <span className="hidden text-[14px] font-semibold sm:block">
                    View course
                  </span>
                  <ChevronRight className="h-5 w-5 transition group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>

      </section>
    </div>
  );
}

function LearningManagementMessage({
  title,
  message,
  retryHref,
}: {
  title: string;
  message: string;
  retryHref?: string;
}) {
  return (
    <div
      role="alert"
      className="space-y-3 rounded-2xl border border-[#D8E4DF] bg-white p-6"
    >
      <h1 className="text-lg font-bold text-[#082F27]">{title}</h1>
      <p className="text-sm text-slate-600">{message}</p>
      {retryHref && (
        <Link
          href={retryHref}
          className="inline-flex rounded-xl bg-[#187055] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#145C46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#187055] focus-visible:ring-offset-2"
        >
          Try again
        </Link>
      )}
    </div>
  );
}
