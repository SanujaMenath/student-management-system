import type { Metadata } from 'next';
import { CalendarClock, CheckCircle2, FileText, Send } from 'lucide-react';
import DownloadAdmissionForm from '@/components/admissions/download-admission-form';
import PublicNavbar from '@/components/shared/PublicNavbar';
import Footer from '@/components/shared/Footer';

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
    <div className="flex min-h-screen flex-col bg-white font-sans text-[#374151]">
      <PublicNavbar />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-6 py-12">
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

      <Footer />
    </div>
  );
}