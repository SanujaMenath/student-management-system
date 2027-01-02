'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { changeOwnPassword } from '@/actions/auth';

export default function ChangePasswordCard() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    startTransition(async () => {
      const result = await changeOwnPassword(newPassword);
      if (!result.success) {
        setError(result.error ?? 'Unable to update your password.');
        return;
      }

      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Your password has been changed successfully.');
    });
  };

  const inputClassName =
    'w-full rounded-[12px] border border-[#D8E4DF] px-3.5 py-2.5 pr-11 text-[14px] text-[#374151] outline-none focus:border-[#187055] focus:ring-2 focus:ring-[#187055]/20';

  return (
    <section className="rounded-[16px] border border-[#D8E4DF] bg-white p-5">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[#187055]">
          <KeyRound className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-[16px] font-semibold text-[#111827]">Change password</h2>
          <p className="text-[12px] text-[#6B7280]">Use at least 8 characters, including a letter and a number.</p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-[10px] border border-red-200 bg-red-50 p-3 text-[13px] text-red-700">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="mb-3 rounded-[10px] border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-700">
          {success}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="new-password" className="mb-1.5 block text-[13px] font-medium text-[#374151]">
            New password
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setError(null);
                setSuccess(null);
              }}
              className={inputClassName}
            />
            <button
              type="button"
              aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
              onClick={() => setShowPasswords((shown) => !shown)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
            >
              {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="confirm-new-password" className="mb-1.5 block text-[13px] font-medium text-[#374151]">
            Confirm new password
          </label>
          <input
            id="confirm-new-password"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={8}
            required
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setError(null);
              setSuccess(null);
            }}
            className={inputClassName}
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[12px] bg-[#187055] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#145C46] disabled:opacity-60"
        >
          {isPending ? 'Updating...' : 'Update password'}
        </button>
      </form>
    </section>
  );
}
