'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface AccountCredentialsSummaryProps {
  email: string;
  temporaryPassword: string;
  buttonLabel?: string;
}

export default function AccountCredentialsSummary({
  email,
  temporaryPassword,
  buttonLabel = 'Copy credentials',
}: AccountCredentialsSummaryProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const copyCredentials = async () => {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(
        `Email: ${email}\nTemporary password: ${temporaryPassword}`
      );
      setCopied(true);
    } catch {
      setCopied(false);
      setCopyError('Unable to access the clipboard. Please copy the credentials manually.');
    }
  };

  return (
    <div className="space-y-3 rounded-[12px] border border-[#B8D3C8] bg-[#F5F8F7] p-4">
      <p className="text-[13px] font-semibold text-[#082F27]">
        Save these credentials now. The temporary password will only be shown once.
      </p>
      <div className="space-y-2 text-[13px]">
        <p className="break-all"><span className="font-semibold">Email:</span> {email}</p>
        <p className="break-all"><span className="font-semibold">Temporary password:</span> {temporaryPassword}</p>
      </div>
      <button
        type="button"
        onClick={copyCredentials}
        className="inline-flex items-center gap-2 rounded-[10px] bg-[#187055] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#145C46]"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copied ? 'Copied' : buttonLabel}
      </button>
      {copyError && <p role="alert" className="text-[12px] text-red-700">{copyError}</p>}
    </div>
  );
}
