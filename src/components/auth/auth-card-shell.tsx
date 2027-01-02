import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

interface AuthCardShellProps {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthCardShell({
  icon,
  title,
  description,
  children,
}: AuthCardShellProps) {
  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F5F8F7] font-sans text-[#374151]">
      <div className="relative w-full lg:w-[48%] bg-[#082F27] text-white p-8 lg:p-16 flex flex-col justify-between overflow-hidden">
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full border-[40px] border-white/[0.03] pointer-events-none" />
        <div className="absolute -bottom-48 -right-48 w-[500px] h-[500px] rounded-full border-[50px] border-white/[0.02] pointer-events-none" />

        <div className="z-10">
          <div className="flex items-center gap-3">
            <div className="shrink-0 rounded-lg bg-white p-1">
              <Image
                src="/Handahamy Educational Institute Logo.png"
                alt="Handahamy Educational Institute"
                width={48}
                height={48}
                priority
                className="h-12 w-12 object-contain"
              />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wider uppercase">Handahamy</h1>
              <p className="text-[10px] tracking-widest text-emerald-200 uppercase font-medium">
                Educational Institute
              </p>
            </div>
          </div>
        </div>

        <div className="my-16 lg:my-0 max-w-lg z-10">
          <p className="text-xs font-semibold tracking-widest text-emerald-300 uppercase mb-4">
            Account Recovery
          </p>
          <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] mb-6">
            Your portal, safely within reach.
          </h2>
          <p className="text-sm lg:text-base text-emerald-100/80 leading-relaxed font-light">
            Reset your password with a secure, time-limited link to keep student
            information private and protected.
          </p>
        </div>

        <div className="z-10">
          <p className="text-xs text-emerald-200/60 font-light">
            Student Management System · IS Group 06
          </p>
        </div>
      </div>

      <div className="relative w-full lg:w-[52%] flex flex-col justify-between items-center p-6 lg:p-12">
        <div className="w-full flex justify-end">
          <Link
            href="/"
            className="inline-flex items-center text-sm font-semibold text-[#082F27] hover:opacity-80 transition-opacity"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to website
          </Link>
        </div>

        <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 shadow-[0_10px_40px_-15px_rgba(0,0,0,0.07)] border border-[#D8E4DF] my-8">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F0EC] border border-[#D8E4DF] flex items-center justify-center mb-6 text-[#187055]">
            {icon}
          </div>

          <h3 className="text-2xl font-bold text-[#082F27] tracking-tight">
            {title}
          </h3>
          <p className="text-sm text-[#6B7280] mt-1 mb-6">{description}</p>

          {children}
        </div>
      </div>
    </div>
  );
}
