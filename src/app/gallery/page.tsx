import type { Metadata } from 'next';

import PublicNavbar from '@/components/shared/PublicNavbar';
import Footer from '@/components/shared/Footer';
import ChatWidget from '@/components/chat/ChatWidget';

import { getPublicGallery } from '@/actions/public-gallery';
import GalleryGrid from './GalleryGrid';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Gallery | Handahamy Educational Institute',
  description:
    'Explore joyful moments from our learning community at Handahamy.',
};

export default async function GalleryPage() {
  const result = await getPublicGallery();

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <PublicNavbar />

      <main className="flex-1">
        <section className="bg-gradient-to-r from-[#F0F8F4] to-[#FCF8EC] px-6 py-20 text-center lg:py-24">
          <p className="mb-7 text-xs font-bold uppercase tracking-[0.2em] text-[#187055]">
            Our Gallery
          </p>

          <h1 className="mx-auto max-w-4xl text-4xl font-semibold leading-tight tracking-tight text-[#082F27] sm:text-5xl lg:text-[60px]">
            Joyful moments from our learning community
          </h1>

          <p className="mx-auto mt-8 max-w-3xl text-base leading-relaxed text-gray-600 lg:text-lg">
            A glimpse into the everyday discoveries, friendships and
            celebrations at Handahamy.
          </p>
        </section>

        <section className="mx-auto w-full max-w-7xl px-6 py-14 lg:px-12 lg:py-20">
          {'error' in result ? (
            <div
              role="alert"
              className="rounded-xl bg-red-50 p-5 text-center text-sm text-red-700"
            >
              {result.error}
            </div>
          ) : (
            <GalleryGrid initialAlbums={result.albums} />
          )}
        </section>
      </main>

      <Footer />
      <ChatWidget />
    </div>
  );
}