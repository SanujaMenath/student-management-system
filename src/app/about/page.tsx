import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Eye,
  Target,
  ShieldCheck,
  Sprout,
  HeartHandshake,
} from 'lucide-react';

import PublicNavbar from '@/components/shared/PublicNavbar';
import Footer from '@/components/shared/Footer';
import ChatWidget from '@/components/chat/ChatWidget';

export const metadata: Metadata = {
  title: 'About Us | Handahamy Educational Institute',
  description:
    'Discover the vision, mission and values of Handahamy Educational Institute.',
};

const values = [
  {
    icon: ShieldCheck,
    title: 'Safe and caring environment',
    description:
      'Creating a welcoming space where children feel secure, respected and supported.',
  },
  {
    icon: Sprout,
    title: 'Child-centred learning',
    description:
      'Encouraging curiosity, creativity and confidence through meaningful learning experiences.',
  },
  {
    icon: HeartHandshake,
    title: 'Family partnership',
    description:
      'Building meaningful relationships with families to support every child’s development.',
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-[#082F27]">
      <PublicNavbar />

      <main className="flex-1">
        <section className="bg-linear-to-br from-[#EDF6F0] to-[#FCF8EC]">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:px-12 lg:py-24">
            <div>
              <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-[#187055]">
                About Handahamy
              </p>

              <h1 className="max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Where little steps lead to{' '}
                <span className="text-[#187055]">
                  bright futures.
                </span>
              </h1>

              <p className="mt-6 max-w-lg text-base leading-8 text-gray-600">
                At Handahamy Educational Institute, we believe
                that every child deserves a joyful beginning.
                We nurture curious minds, encourage creativity
                and help young learners grow with confidence.
              </p>

              <Link
                href="/admissions"
                className="mt-8 inline-flex items-center gap-3 rounded-xl bg-[#0C4A35] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#072B20]"
              >
                Explore admissions
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>

            <div className="flex items-center justify-center">
  <Image
    src="/Handahamy Educational Institute Logo.png"
    alt="Handahamy Educational Institute Logo"
    width={420}
    height={420}
    priority
    className="h-auto w-full max-w-[420px] object-contain"
  />
</div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 py-20 lg:px-12">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              A foundation for lifelong learning
            </h2>

            <p className="mt-5 leading-8 text-gray-600">
              We aim to provide an inclusive and nurturing
              educational experience that supports the social,
              emotional, physical and intellectual development
              of every child.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <article className="rounded-[24px] border border-[#D8E4DF] bg-[#EFF7F2] p-8 lg:p-10">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#187055]">
                <Eye size={28} aria-hidden="true" />
              </div>

              <h3 className="text-2xl font-semibold">
                Our vision
              </h3>

              <p className="mt-4 leading-8 text-gray-600">
                To inspire confident, curious and compassionate
                young learners who are prepared to embrace
                future opportunities with a love for learning.
              </p>
            </article>

            <article className="rounded-[24px] border border-[#EDE4CE] bg-[#FCF8ED] p-8 lg:p-10">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#187055]">
                <Target size={28} aria-hidden="true" />
              </div>

              <h3 className="text-2xl font-semibold">
                Our mission
              </h3>

              <p className="mt-4 leading-8 text-gray-600">
                To provide a safe, supportive and engaging
                learning environment where children can
                discover their abilities, build meaningful
                relationships and reach their full potential.
              </p>
            </article>
          </div>
        </section>

        <section className="bg-[#F5F8F7]">
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-12">
            <div className="mb-12 text-center">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                What makes us different
              </h2>

              <p className="mt-4 text-gray-600">
                The values that guide our learning community.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {values.map(({ icon: Icon, title, description }) => (
                <article
                  key={title}
                  className="rounded-[20px] border border-[#D8E4DF] bg-white p-8 transition-shadow hover:shadow-md"
                >
                  <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F4EC] text-[#187055]">
                    <Icon size={27} aria-hidden="true" />
                  </div>

                  <h3 className="text-xl font-semibold">
                    {title}
                  </h3>

                  <p className="mt-4 text-sm leading-7 text-gray-600">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 py-16 lg:px-12 lg:py-20">
          <div className="rounded-[28px] bg-[#082F27] px-6 py-16 text-center text-white sm:px-12">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Begin your child&apos;s learning journey with us
            </h2>

            <p className="mx-auto mt-5 max-w-xl leading-7 text-[#C7DFD5]">
              Discover a community that celebrates every
              little achievement and supports every step
              of your child&apos;s growth.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/admissions"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-[#082F27] transition hover:bg-[#E8F4EC]"
              >
                Explore admissions
                <ArrowRight size={18} aria-hidden="true" />
              </Link>

              <Link
                href="/gallery"
                className="rounded-xl border border-white/40 px-6 py-3.5 text-sm font-semibold transition hover:bg-white/10"
              >
                View gallery
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <ChatWidget />
    </div>
  );
}