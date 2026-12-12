'use client';

import { useMemo, useState } from 'react';
import {
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  Search,
  Video,
} from 'lucide-react';
import type { ParentLearningMaterial } from '@/types/parent-learning-management';
import type { LearningMaterialFileType } from '@/types/learning-materials';
import { ParentMaterialDownload } from './ParentMaterialDownload';

const materialIcons: Record<string, typeof FileText> = {
  PDF: FileText,
  Document: FileText,
  Video,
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

  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unitIndex]}`;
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

export function ParentCourseMaterials({
  materials,
}: {
  materials: ParentLearningMaterial[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFileType, setSelectedFileType] = useState<
    LearningMaterialFileType | 'All'
  >('All');

  const availableFileTypes = useMemo(
    () =>
      Array.from(
        new Set(materials.map((material) => material.file_type))
      ).sort(),
    [materials]
  );

  const filteredMaterials = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return materials.filter((material) => {
      const matchesFileType =
        selectedFileType === 'All' ||
        material.file_type === selectedFileType;
      const matchesSearch =
        !query ||
        [
          material.title,
          material.description ?? '',
          material.file_name,
          material.file_type,
        ].some((value) => value.toLowerCase().includes(query));

      return matchesFileType && matchesSearch;
    });
  }, [materials, searchQuery, selectedFileType]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedFileType('All');
  };
  const filtersActive =
    searchQuery.trim() !== '' || selectedFileType !== 'All';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="course-material-search" className="sr-only">
            Search learning materials
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="course-material-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search this course..."
            className="w-full rounded-xl border border-[#B8D3C8] bg-white py-3 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#187055]"
          />
        </div>

        <div className="sm:w-44">
          <label htmlFor="course-file-type" className="sr-only">
            Filter by file type
          </label>
          <select
            id="course-file-type"
            value={selectedFileType}
            onChange={(event) =>
              setSelectedFileType(
                event.target.value as LearningMaterialFileType | 'All'
              )
            }
            className="w-full rounded-xl border border-[#B8D3C8] bg-white px-3 py-3 text-sm font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#187055]"
          >
            <option value="All">All file types</option>
            {availableFileTypes.map((fileType) => (
              <option key={fileType} value={fileType}>
                {fileType}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredMaterials.length === 0 ? (
        <div
          role="status"
          className="rounded-2xl border border-dashed border-[#B8D3C8] bg-white px-6 py-10 text-center"
        >
          <p className="text-sm font-semibold text-[#082F27]">
            No materials match these filters
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 text-xs font-semibold text-[#187055] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#187055]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span
              aria-live="polite"
              className="text-xs font-semibold text-slate-500"
            >
              {filtersActive
                ? `Showing ${filteredMaterials.length} of ${materials.length} materials`
                : `${materials.length} ${
                    materials.length === 1 ? 'material' : 'materials'
                  }`}
            </span>
            {filtersActive && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-[#187055] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#187055]"
              >
                Clear filters
              </button>
            )}
          </div>
          {filteredMaterials.map((material) => {
            const Icon = materialIcons[material.file_type] || FileText;
            const addedDate = formatAddedDate(material.created_at);

            return (
              <details
                key={material.id}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <summary className="flex cursor-pointer list-none items-center gap-3 p-5 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#187055]">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E5EEE9] text-[#14533E]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-bold text-slate-800">
                      {material.title}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {material.description || 'No description provided.'}
                    </p>
                  </div>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>

                <div className="border-t border-slate-100 bg-[#FAFBFA] px-5 py-4">
                  <p className="text-xs font-semibold text-slate-700">
                    {material.title}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span>{material.file_type}</span>
                    <span aria-hidden="true">•</span>
                    <span>Added {addedDate}</span>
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
      )}
    </div>
  );
}
