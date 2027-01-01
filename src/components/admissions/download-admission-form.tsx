import { Download, FileText } from 'lucide-react';
import { getCurrentAdmissionForm } from '@/actions/admission-forms';

function formatSize(bytes: number | null) {
  if (!bytes) return '';
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// Server component: drop <DownloadAdmissionForm /> anywhere on the public admissions page.
export default async function DownloadAdmissionForm() {
  const form = await getCurrentAdmissionForm();

  return (
    <div className="flex flex-col gap-4 rounded-[16px] border border-[#D8E4DF] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[#187055]">
          <FileText className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-[16px] font-semibold text-[#111827]">Admission form</h3>
          <p className="mt-0.5 text-[14px] text-[#6B7280]">
            {form
              ? `Download, print and complete the form (PDF${form.file_size ? `, ${formatSize(form.file_size)}` : ''}).`
              : 'The admission form is not available yet. Please check back soon or contact the school office.'}
          </p>
        </div>
      </div>

      {form ? (
        <a
          href={form.url}
          className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#187055] px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#145C46]"
        >
          <Download className="h-4 w-4" />
          Download form
        </a>
      ) : (
        <span className="inline-flex items-center justify-center rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7] px-5 py-2.5 text-[14px] font-semibold text-[#9CA3AF]">
          Not available yet
        </span>
      )}
    </div>
  );
}