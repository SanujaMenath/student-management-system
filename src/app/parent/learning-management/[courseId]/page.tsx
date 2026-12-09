
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMyChildrenForLearning } from '@/actions/children';
import { getParentLearningMaterials } from '@/actions/learning-materials';
import {
  getParentLearningCourseSlug,
  getParentLearningCourseSubject,
} from '@/lib/parent-learning-slugs';
import {
  ArrowLeft,
  ChevronDown,
  FileText,
  Video,
  Image as ImageIcon,
  Link as LinkIcon,
} from 'lucide-react';
import { ParentMaterialDownload } from './ParentMaterialDownload';

const materialIcons: Record<string, typeof FileText> = {
  PDF: FileText,
  Document: FileText,
  Video: Video,
  Image: ImageIcon,
  Link: LinkIcon,
};

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;

  const units = ['KB', 'MB', 'GB'];
  let size = bytes / 1024;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  const digits = size >= 10 ? 0 : 1;
  return `${size.toFixed(digits)} ${units[unitIndex]}`;
}

function formatAddedDate(createdAt: string): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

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


        {/* Learning Materials */}
        <div className="space-y-3">

          {courseMaterials.map((material) => {
            const Icon = materialIcons[material.file_type] || FileText;
            const addedDate = formatAddedDate(material.created_at);

            return (
              <details
                key={material.id}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
              >

                <summary className="flex cursor-pointer list-none items-center gap-3 p-5 transition hover:bg-slate-50">

                  {/* Material Icon */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E5EEE9] text-[#14533E]">
                    <Icon className="h-5 w-5" />
                  </div>

                  {/* Material Information */}
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-slate-800">
                      {material.title}
                    </h4>

                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {material.description}
                    </p>
                  </div>

                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" />

                </summary>

                {/* Expanded Material Details */}
                <div className="border-t border-slate-100 bg-[#FAFBFA] px-5 py-4">

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        {material.title}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                        <span>{material.file_type}</span>
                        <span>•</span>
                        <span>Added {addedDate}</span>
                      </div>
                    </div>


                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    {material.description || 'No description provided.'}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
                    <span>File: {material.file_name}</span>
                    <span>Size: {formatFileSize(material.file_size)}</span>
                  </div>

                  <div className="mt-4">
                    <ParentMaterialDownload
                      materialId={material.id}
                      fileName={material.file_name}
                    />
                  </div>

                </div>

              </details>
            );
          })}

        </div>
      </section>
    </div>
  );
}
