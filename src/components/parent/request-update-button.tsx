'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, Pencil, X } from 'lucide-react';
import { requestChildUpdate } from '@/actions/child-profile';

export default function RequestUpdateButton({
  studentId,
  childName,
}: {
  studentId: string;
  childName: string;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  function close() {
    setOpen(false);
    // Reset after the dialog closes so the next request starts clean
    setTimeout(() => {
      setMessage('');
      setError('');
      setSent(false);
    }, 200);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const result = await requestChildUpdate(studentId, message);
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setSent(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
      >
        <Pencil className="h-3.5 w-3.5" />
        Request update
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) close();
          }}
        >
          <div className="w-full max-w-md rounded-[16px] bg-white p-6 text-[#374151] shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-[#082F27]">Request an update</h3>
                <p className="mt-1 text-[13px] text-[#6B7280]">
                  Tell the administration what should be changed in {childName}&apos;s profile.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="rounded-full p-1 text-[#6B7280] hover:bg-[#F5F8F7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {sent ? (
              <div className="mt-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#187055]" />
                <p className="mt-3 text-[14px] font-semibold text-[#082F27]">Request sent</p>
                <p className="mt-1 text-[13px] text-[#6B7280]">
                  The administration will review it and contact you if needed.
                </p>
                <button
                  type="button"
                  onClick={close}
                  className="mt-5 rounded-[12px] bg-[#187055] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#145a45]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-4">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={500}
                  rows={5}
                  required
                  placeholder="Example: Please update my phone number, or add a peanut allergy to my child's health information."
                  className="w-full resize-none rounded-[12px] border border-[#B8D3C8] p-3 text-[14px] outline-none focus:border-[#187055] focus:ring-2 focus:ring-[#187055]/20"
                />
                <div className="mt-1 text-right text-[11px] text-[#6B7280]">
                  {message.length}/500
                </div>

                {error && <p className="mt-2 text-[13px] text-red-600">{error}</p>}

                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={close}
                    disabled={busy}
                    className="rounded-[12px] border border-[#B8D3C8] px-4 py-2.5 text-[14px] font-semibold text-[#082F27] hover:bg-[#F5F8F7] disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy || message.trim().length < 5}
                    className="inline-flex items-center gap-2 rounded-[12px] bg-[#187055] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#145a45] disabled:opacity-60"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Send request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}