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
  searchParams: Promise<{ child?: string }>;
}) {
  const { child: childId } = await searchParams;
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
    <div className="space-y-7 text-slate-900">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">
          Learning management
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Follow your child&apos;s learning journey.
        </p>
      </div>

      <section className="space-y-4" aria-label="Learning courses">
        <div className="flex flex-col gap-3 rounded-2xl border border-[#D8E4DF] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          {childrenResult.children.length > 1 ? (
            <form
              method="get"
              className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-end"
            >
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="learning-child"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#14533E]"
                >
                  Viewing learning for
                </label>
                <select
                  id="learning-child"
                  name="child"
                  defaultValue={child.id}
                  className="w-full rounded-xl border border-[#B8D3C8] bg-[#F5F8F7] px-3 py-2.5 text-sm font-semibold text-[#082F27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#187055]"
                >
                  {childrenResult.children.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.first_name} {item.last_name}
                      {item.class_name ? ` - ${item.class_name}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#187055] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#145C46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#187055] focus-visible:ring-offset-2"
              >
                View child
              </button>
            </form>
          ) : (
            <div>
              <p className="text-sm font-bold text-[#082F27]">
                {child.first_name} {child.last_name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {child.class_name ?? 'No class assigned'}
              </p>
            </div>
          )}
          <span
            aria-live="polite"
            className="w-fit rounded-full bg-[#E5EEE9] px-3 py-1.5 text-xs font-semibold text-[#14533E]"
          >
            {courses.length} {courses.length === 1 ? 'Course' : 'Courses'}
          </span>
        </div>

        {courses.length === 0 ? (
          <div
            role="status"
            className="rounded-2xl border border-dashed border-[#B8D3C8] bg-white px-6 py-10 text-center"
          >
            <p className="text-sm font-semibold text-[#082F27]">
              {child.class_id === null
                ? 'No class assigned yet'
                : 'No learning materials available'}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {child.class_id === null
                ? 'Learning courses will appear here after your child is assigned to a class.'
                : "Courses will appear here when materials are shared with your child's class."}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {courses.map((course, index) => (
              <Link
                key={course.subject}
                href={`/parent/learning-management/${getParentLearningCourseSlug(course.subject)}?child=${encodeURIComponent(child.id)}`}
                className="group flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.03)] transition hover:border-[#B7D2C5] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#187055] focus-visible:ring-offset-2"
              >
                <div
                  className={`h-14 w-1.5 shrink-0 rounded-full ${courseColors[index % courseColors.length]}`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-bold text-slate-900">
                    {course.subject}
                  </h2>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {course.materials.length}{' '}
                    {course.materials.length === 1 ? 'material' : 'materials'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-[#14533E]">
                  <span className="hidden text-xs font-semibold sm:block">
                    View course
                  </span>
                  <ChevronRight className="h-5 w-5 transition group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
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
