'use client';

import { useState } from 'react';
import { AlertCircle, Download, LoaderCircle } from 'lucide-react';
import { getParentMaterialDownloadUrl } from '@/actions/learning-materials';

export function ParentMaterialDownload({
  materialId,
  fileName,
}: {
  materialId: string;
  fileName: string;
}) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleDownload() {
    if (isDownloading) return;

    setIsDownloading(true);
    setErrorMessage(null);

    try {
      const result = await getParentMaterialDownloadUrl(materialId);

      if (!result.signedUrl) {
        setErrorMessage(
          result.error || 'Unable to download this learning material.'
        );
        return;
      }

      const link = document.createElement('a');
      link.href = result.signedUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to download this learning material.'
      );
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleDownload}
        disabled={isDownloading}
        className="inline-flex items-center gap-2 rounded-xl bg-[#187055] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#145C46] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#187055] focus-visible:ring-offset-2"
      >
        {isDownloading ? (
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-4 w-4" aria-hidden="true" />
        )}
        {isDownloading ? 'Preparing...' : 'Download'}
      </button>

      {errorMessage && (
        <p
          role="alert"
          className="flex items-center gap-2 text-xs font-medium text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {errorMessage}
        </p>
      )}
    </div>
  );
}
