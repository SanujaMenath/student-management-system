import Link from 'next/link';
import { ShieldAlert, ArrowLeft, LogOut, Home } from 'lucide-react';
import { logout } from '@/actions/auth';

export default function UnauthorizedPage() {
  return (
    <main className="min-h-screen bg-[#F5F8F7] font-sans text-[#374151] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-[#D8E4DF] rounded-[16px] p-8 shadow-sm text-center">
        {/* Icon */}
        <div className="mx-auto w-14 h-14 rounded-[16px] bg-red-50 border border-red-200 flex items-center justify-center text-[#EF4444]">
          <ShieldAlert className="w-7 h-7" />
        </div>

        {/* Copy */}
        <p className="mt-6 text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
          Access Denied · 403
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[#082F27]">
          Unauthorized Access
        </h1>
        <p className="mt-2 text-[14px] text-[#6B7280] leading-relaxed">
          Your account does not have permission to view that portal. Please sign
          in with an authorized account or return to the homepage.
        </p>

        {/* Actions */}
        <div className="mt-7 space-y-3">
          <Link
            href="/"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[12px] bg-[#187055] hover:bg-[#145C46] text-white text-[14px] font-semibold transition-colors"
          >
            <Home className="w-4 h-4" />
            Return to homepage
          </Link>

          <form action={logout}>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[12px] border border-[#B8D3C8] bg-white hover:bg-[#F5F8F7] text-[#082F27] text-[14px] font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out and switch account
            </button>
          </form>
        </div>

        {/* Subtle footer link */}
        <div className="mt-6 pt-5 border-t border-[#E5E7EB]">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#187055] hover:text-[#145C46] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to login
          </Link>
        </div>
      </div>
    </main>
  );
}