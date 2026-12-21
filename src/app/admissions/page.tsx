import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarClock, CheckCircle2, FileText, Send } from 'lucide-react';
import DownloadAdmissionForm from '@/components/admissions/download-admission-form';

export const metadata: Metadata = {
  title: 'Admissions | Handahamy Educational Institute',
  description: 'Download the admission form and learn how to apply to Handahamy Educational Institute.',
};

const steps = [
  {
    icon: FileText,
    title: 'Download the form',
    text: 'Download the admission form below and print it, or fill it in on your device.',
  },
  {
    icon: Send,
    title: 'Submit your application',
    text: 'Return the completed form to the school office together with the required documents.',
  },
  {
    icon: CalendarClock,
    title: 'Interview',
    text: 'Our team reviews your application and contacts you to arrange a short interview.',
  },
  {
    icon: CheckCircle2,
    title: 'Admission confirmed',
    text: 'Once approved, we will let you know the next steps to welcome your child.',
  },
];

export default function PublicAdmissionsPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-[#374151]">
      {/* Simple top bar */}
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link href="/" className="block">
            <span className="block text-[20px] font-extrabold tracking-wide text-[#082F27]">HANDAHAMY</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6B7280]">
              Educational Institute
            </span>
          </Link>
          <nav className="flex items-center gap-5 text-[14px] font-medium">
            <Link href="/" className="text-[#374151] hover:text-[#082F27]">
              Home
            </Link>
            <Link href="/auth/login" className="rounded-[12px] bg-[#082F27] px-4 py-2 font-semibold text-white hover:bg-[#0C4A35]">
              Login
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-10 px-5 py-12">
        {/* Intro */}
        <section>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#187055]">Admissions</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-[#082F27] sm:text-5xl">
            Join the Handahamy family
          </h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-[#6B7280]">
            Applying is simple. Download the admission form, complete it, and return it to us. We will guide you through
            every step.
          </p>
        </section>

        {/* Download form */}
        <section>
          <DownloadAdmissionForm />
        </section>

        {/* How to apply */}
        <section>
          <h2 className="text-2xl font-semibold text-[#082F27]">How to apply</h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <div key={s.title} className="rounded-[16px] border border-[#D8E4DF] bg-white p-5">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[#187055]">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <span className="text-[12px] font-semibold text-[#9CA3AF]">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 text-[16px] font-semibold text-[#111827]">{s.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#6B7280]">{s.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E7EB] py-6 text-center text-[12px] text-[#9CA3AF]">
        © {new Date().getFullYear()} Handahamy Educational Institute
      </footer>
    </div>
  );
}