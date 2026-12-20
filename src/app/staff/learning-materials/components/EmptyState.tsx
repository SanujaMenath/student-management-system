import { FolderOpen, SearchX, RotateCcw } from 'lucide-react';

interface EmptyStateProps {
  isFiltered: boolean;
  onResetFilters?: () => void;
}

export function EmptyState({ isFiltered, onResetFilters }: EmptyStateProps) {
  if (isFiltered) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[#B8D3C8] bg-white px-6 py-14 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[#6B7280]">
          <SearchX className="h-7 w-7" />
        </div>
        <h3 className="mt-4 text-[16px] font-semibold text-[#111827]">
          No matching learning materials
        </h3>
        <p className="mt-1 max-w-sm text-[12px] sm:text-[14px] font-normal text-[#6B7280]">
          No materials match your current search or filter criteria. Try adjusting your query or resetting the filters.
        </p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-[12px] border border-[#B8D3C8] bg-white px-4 py-2 text-[14px] font-semibold text-[#082F27] hover:bg-[#F5F8F7] transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            Reset all filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[#B8D3C8] bg-white px-6 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-[12px] bg-[#EAF4FA] text-[#195477]">
        <FolderOpen className="h-8 w-8 text-[#24628A]" />
      </div>
      <h3 className="mt-4 text-[16px] font-semibold text-[#111827]">
        No learning materials uploaded yet
      </h3>
      <p className="mt-1 max-w-md text-[12px] sm:text-[14px] font-normal leading-relaxed text-[#6B7280]">
        There are currently no worksheets, handouts, or multimedia resources uploaded for this classroom. Once uploaded, materials will appear here.
      </p>
    </div>
  );
}

