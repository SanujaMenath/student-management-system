'use client';

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Image as ImageIcon, X } from 'lucide-react';

import {
  getPublicGallery,
  type PublicGalleryAlbum,
} from '@/actions/public-gallery';

function formatDate(date: string | null) {
  if (!date) return '';

  return new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

export default function GalleryGrid({
  initialAlbums,
}: {
  initialAlbums: PublicGalleryAlbum[];
}) {
  const [albums, setAlbums] =
    useState<PublicGalleryAlbum[]>(initialAlbums);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const dialogRef = useRef<HTMLDialogElement>(null);

  const selected = albums.find(album => album.id === selectedId);

  const previewPhoto =
  previewIndex === null
    ? null
    : selected?.photos[previewIndex] ?? null;

  useEffect(() => {
    if (selected && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, [selected]);

  async function openAlbum(id: string) {
    setOpeningId(id);
    setError('');

    try {
      const result = await getPublicGallery();

      if ('error' in result) {
        throw new Error(result.error);
      }

      setAlbums(result.albums);

      if (!result.albums.some(album => album.id === id)) {
        setError('This album is no longer available.');
        return;
      }

      setPreviewIndex(null);
      setSelectedId(id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to open album.'
      );
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <div className="space-y-6">

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {albums.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#B8D3C8] bg-[#F5F8F7] p-12 text-center">
          <ImageIcon
            size={40}
            className="mx-auto mb-4 text-[#187055]"
          />

          <h2 className="text-xl font-semibold text-[#082F27]">
            No albums available yet
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Please check back soon for more joyful moments.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {albums.map(album => (
            <article
              key={album.id}
              className="group overflow-hidden rounded-2xl border border-[#D8E4DF] bg-white transition-shadow hover:shadow-lg"
            >
              <button
                type="button"
                className="block w-full text-left disabled:opacity-60"
                disabled={openingId !== null}
                aria-label={`View ${album.title} album`}
                onClick={() => void openAlbum(album.id)}
              >
                <span className="block aspect-[16/9] overflow-hidden bg-[#F5F8F7]">
                  <img
                    src={album.photos[0].url}
                    alt={album.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </span>

                <span className="flex items-end justify-between gap-4 p-5 sm:p-6">
                  <span className="block">
                    {album.event_date && (
                      <span className="mb-2 block text-sm text-gray-500">
                        {formatDate(album.event_date)}
                      </span>
                    )}

                    <span className="block text-xl font-semibold text-[#082F27]">
                      {album.title}
                    </span>

                    <span className="mt-2 block text-sm text-gray-500">
                      {album.photos.length}{' '}
                      {album.photos.length === 1 ? 'photo' : 'photos'}
                    </span>
                  </span>

                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#187055] text-white transition-colors group-hover:bg-[#082F27]">
                    {openingId === album.id ? (
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                      <ArrowRight size={22} />
                    )}
                  </span>
                </span>
              </button>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <dialog
          ref={dialogRef}
          aria-labelledby="gallery-dialog-title"
          className="fixed inset-0 m-auto max-h-[90dvh] w-[92%] max-w-5xl overflow-y-auto rounded-[20px] border-0 bg-white p-6 shadow-xl backdrop:bg-[#082F27]/75 backdrop:backdrop-blur-sm md:p-8"
          onCancel={event => {
            event.preventDefault();
            setSelectedId(null);
          }}
        >
          <div className="mb-6 flex items-start justify-between gap-4 border-b border-[#D8E4DF] pb-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#187055]">
                Our Gallery
              </p>

              <h2
                id="gallery-dialog-title"
                className="text-2xl font-semibold text-[#082F27]"
              >
                {selected.title}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {selected.photos.length}{' '}
                {selected.photos.length === 1 ? 'photo' : 'photos'}
                {selected.event_date &&
                  ` · ${formatDate(selected.event_date)}`}
              </p>

              {selected.description && (
                <p className="mt-3 text-sm text-gray-600">
                  {selected.description}
                </p>
              )}
            </div>

            <button
              type="button"
              aria-label="Close gallery"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F8F7] text-[#082F27] hover:bg-[#D8E4DF]"
              onClick={() => setSelectedId(null)}
            >
              <X size={24} />
            </button>
          </div>

          {previewPhoto ? (
  <div className="space-y-4">
    <button
      type="button"
      className="text-sm font-semibold text-[#187055] hover:underline"
      onClick={() => setPreviewIndex(null)}
    >
      ← Back to photos
    </button>

    <img
      src={previewPhoto.url}
      alt={previewPhoto.caption || selected.title}
      className="max-h-[65vh] w-full rounded-xl bg-[#F5F8F7] object-contain"
    />

    <div className="flex items-center justify-between gap-3">
  <button
    type="button"
    disabled={previewIndex === null || previewIndex === 0}
    className="rounded-xl bg-[#187055] px-4 py-2 text-sm font-medium text-white hover:bg-[#082F27] disabled:opacity-40"
    onClick={() =>
      setPreviewIndex(current =>
        current === null ? null : Math.max(0, current - 1)
      )
    }
  >
    ← Previous
  </button>

  <span className="text-sm font-medium text-gray-500">
    {(previewIndex ?? 0) + 1} / {selected.photos.length}
  </span>

  <button
    type="button"
    disabled={
      previewIndex === null ||
      previewIndex >= selected.photos.length - 1
    }
    className="rounded-xl bg-[#187055] px-4 py-2 text-sm font-medium text-white hover:bg-[#082F27] disabled:opacity-40"
    onClick={() =>
      setPreviewIndex(current =>
        current === null
          ? null
          : Math.min(selected.photos.length - 1, current + 1)
      )
    }
  >
    Next →
  </button>
</div>

    {previewPhoto.caption && (
      <p className="text-center text-sm text-gray-600">
        {previewPhoto.caption}
      </p>
    )}
  </div>
) : (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {selected.photos.map((photo, index) => (
      <figure
        key={photo.id}
        className="overflow-hidden rounded-xl border border-[#D8E4DF]"
      >
        <button
          type="button"
          className="block w-full cursor-zoom-in"
          aria-label={`View photo ${index + 1}`}
          onClick={() => setPreviewIndex(index)}
        >
          <img
            src={photo.url}
            alt={photo.caption || selected.title}
            className="aspect-[4/3] w-full object-cover"
          />
        </button>

        {photo.caption && (
          <figcaption className="p-3 text-sm text-gray-600">
            {photo.caption}
          </figcaption>
        )}
            </figure>
    ))}
  </div>
)}
        </dialog>
      )}
    </div>
  );
}