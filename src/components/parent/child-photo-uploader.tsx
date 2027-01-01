'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { setChildPhoto } from '@/actions/child-profile';

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export default function ChildPhotoUploader({
  studentId,
  photoUrl,
  initials,
}: {
  studentId: string;
  photoUrl: string | null;
  initials: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const ext = TYPES[file.type];
    if (!ext) {
      setError('Please choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('The photo must be 2 MB or smaller.');
      return;
    }

    setBusy(true);
    setError('');

    const supabase = createClient();
    const path = `${studentId}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('student-photos')
      .upload(path, file, { contentType: file.type });

    if (uploadError) {
      setBusy(false);
      setError('Upload failed. Please try again.');
      return;
    }

    const result = await setChildPhoto(studentId, path);
    setBusy(false);

    if (!result.success) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <div className="relative h-20 w-20">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt="Child photo"
            className="h-20 w-20 rounded-full border-2 border-white/20 object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#E5A93C] text-2xl font-extrabold text-slate-900">
            {initials}
          </div>
        )}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          aria-label={photoUrl ? 'Change photo' : 'Add photo'}
          className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#082F27] bg-white text-[#082F27] shadow transition hover:bg-emerald-50 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={onPick}
        />
      </div>

      {error && <p className="max-w-[160px] text-center text-[11px] text-red-200">{error}</p>}
    </div>
  );
}