'use client';

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Upload,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  ArrowRight,
} from 'lucide-react';

import { createClient } from '@/lib/supabase/client';

import {
  getAdminGallery,
  saveGalleryAlbum,
  registerGalleryImage,
  updateGalleryImage,
  deleteGalleryImage,
  deleteGalleryAlbum,
  type GalleryAlbum,
  type GalleryImage,
} from '@/actions/gallery';

type AlbumForm = {
  id?: string;
  title: string;
  description: string;
  event_date: string;
  is_published: boolean;
};

const emptyForm: AlbumForm = {
  title: '',
  description: '',
  event_date: '',
  is_published: false,
};

const primary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#187055] px-5 py-3 text-sm font-semibold text-white hover:bg-[#125840] transition-colors disabled:opacity-50';

const secondary =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-[#B8D3C8] bg-white px-4 py-2.5 text-sm font-medium text-[#082F27] hover:bg-[#F5F8F7] transition-colors disabled:opacity-50';

const field =
  'w-full rounded-xl border border-[#D8E4DF] bg-white px-4 py-3 text-sm outline-none focus:border-[#187055]';

const dialogStyle =
  'fixed inset-0 m-auto max-h-[90dvh] w-[92%] max-w-[680px] overflow-y-auto rounded-[20px] border-0 bg-white p-7 shadow-xl backdrop:bg-[#082F27]/75 backdrop:backdrop-blur-sm';

export default function AdminGalleryPage() {
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState<AlbumForm | null>(null);
  const [editingPhoto, setEditingPhoto] =
    useState<GalleryImage | null>(null);

  const [showDetails, setShowDetails] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [uploadProgress, setUploadProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);

  const albumDialog = useRef<HTMLDialogElement>(null);
  const photoDialog = useRef<HTMLDialogElement>(null);
  const detailsRef = useRef<HTMLElement>(null);

  const selected = albums.find(album => album.id === selectedId);

  const albumImages = images.filter(
    image => image.album_id === selectedId
  );

  useEffect(() => {
    if (form && albumDialog.current && !albumDialog.current.open) {
      albumDialog.current.showModal();
    }
  }, [form]);

  useEffect(() => {
    if (
      editingPhoto &&
      photoDialog.current &&
      !photoDialog.current.open
    ) {
      photoDialog.current.showModal();
    }
  }, [editingPhoto]);

  useEffect(() => {
    if (showDetails) {
      detailsRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [showDetails, selectedId]);

  const loadGallery = useCallback(async () => {
    const result = await getAdminGallery();

    if ('error' in result) {
      throw new Error(result.error);
    }

    setAlbums(result.albums);
    setImages(result.images);

    setSelectedId(current =>
      result.albums.some(album => album.id === current)
        ? current
        : result.albums[0]?.id ?? ''
    );
  }, []);

  useEffect(() => {
    let active = true;

    async function initGallery() {
      try {
        const result = await getAdminGallery();
        if (!active) return;

        if ('error' in result) {
          setError(result.error);
          return;
        }

        setAlbums(result.albums);
        setImages(result.images);
        setSelectedId(current =>
          result.albums.some(album => album.id === current)
            ? current
            : result.albums[0]?.id ?? ''
        );
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Something went wrong.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initGallery();

    return () => {
      active = false;
    };
  }, []);

  async function run(
    operation: () => Promise<void>,
    message: string
  ) {
    setBusy(true);
    setError('');
    setNotice('');

    try {
      await operation();
      await loadGallery();
      setNotice(message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      );

      try {
        await loadGallery();
      } catch {}
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhotos(files: File[]) {
    if (!selected || files.length === 0) return;

    const albumId = selected.id;
    let completed = 0;

    setShowDetails(true);
    setUploadProgress({
      completed: 0,
      total: files.length,
    });

    await run(async () => {
      for (const file of files) {
        if (file.size === 0) {
          throw new Error(`${file.name} is empty.`);
        }

        if (!['image/jpeg', 'image/png'].includes(file.type)) {
          throw new Error('Only JPG and PNG images are allowed.');
        }

        if (file.size > 10 * 1024 * 1024) {
          throw new Error('Each image must be smaller than 10 MB.');
        }
      }

      const supabase = createClient();

      try {
        for (const file of files) {
          const extension =
            file.type === 'image/png' ? 'png' : 'jpg';

          const path =
            `${albumId}/${crypto.randomUUID()}.${extension}`;

          const upload = await supabase.storage
            .from('gallery-images')
            .upload(path, file, {
              contentType: file.type,
              upsert: false,
            });

          if (upload.error) {
            throw new Error(upload.error.message);
          }

          const result = await registerGalleryImage(albumId, path);

          if ('error' in result) {
            const cleanup = await supabase.storage
              .from('gallery-images')
              .remove([path]);

            throw new Error(
              `${result.error}${
                cleanup.error ? ' Storage cleanup also failed.' : ''
              }`
            );
          }

          completed++;

          setUploadProgress({
            completed,
            total: files.length,
          });
        }
      } catch (err) {
        throw new Error(
          `${completed} of ${files.length} photos uploaded. ${
            err instanceof Error ? err.message : 'Upload failed.'
          }`
        );
      }
    }, 'Photos uploaded successfully.');

    setUploadProgress(null);
  }

  return (
    <div className="space-y-6 font-sans text-[#374151]">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#082F27]">
            Gallery management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Create albums, upload photos and control public visibility.
          </p>
        </div>

        <button
          className={primary}
          disabled={busy}
          onClick={() => {
            setError('');
            setForm({ ...emptyForm });
          }}
        >
          Create album
          <ArrowRight size={18} />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl bg-green-50 p-3 text-sm text-green-700"
        >
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-[#B8D3C8] bg-[#F0F7F4] p-6">
        <div className="flex items-center gap-4">
          <Upload size={28} className="text-[#187055]" />

          <div>
            <h3 className="font-semibold text-[#082F27]">
              Upload multiple photos
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              JPG or PNG files, up to 10MB each
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            className="rounded-xl border border-[#B8D3C8] bg-white px-4 py-3 text-sm text-[#082F27]"
            aria-label="Select album"
            value={selectedId}
            disabled={busy || albums.length === 0}
            onChange={e => setSelectedId(e.target.value)}
          >
            {albums.length === 0 && (
              <option value="">Create an album first</option>
            )}

            {albums.map(album => (
              <option key={album.id} value={album.id}>
                {album.title}
              </option>
            ))}
          </select>

          <label
            className={`${secondary} ${
              busy || !selected
                ? 'pointer-events-none opacity-50'
                : 'cursor-pointer'
            }`}
          >
            {uploadProgress
              ? `Uploading ${uploadProgress.completed}/${uploadProgress.total}...`
              : busy
                ? 'Please wait...'
                : 'Choose files'}

            <input
              type="file"
              className="sr-only"
              accept="image/jpeg,image/png"
              multiple
              disabled={busy || !selected}
              onChange={event => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = '';
                void uploadPhotos(files);
              }}
            />
          </label>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">
          Loading gallery...
        </p>
      ) : albums.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#B8D3C8] bg-white p-10 text-center">
          <ImageIcon
            size={36}
            className="mx-auto mb-3 text-[#187055]"
          />

          <h3 className="font-medium text-[#082F27]">
            No albums yet
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Create your first photo album.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {albums.map(album => {
            const photos = images.filter(
              image => image.album_id === album.id
            );

            const cover = photos.find(photo => photo.url);

            return (
              <div
                key={album.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#D8E4DF] bg-white"
              >
                <div className="flex h-44 items-center justify-center overflow-hidden bg-[#F5F8F7]">
                  {cover ? (
                    <img
                      src={cover.url}
                      alt={album.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon
                      size={36}
                      className="text-[#B8D3C8]"
                    />
                  )}
                </div>

                <div className="flex flex-1 flex-col items-start gap-3 p-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      album.is_published
                        ? 'bg-[#DEF1E8] text-[#187055]'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {album.is_published ? 'Published' : 'Draft'}
                  </span>

                  <h3 className="text-base font-semibold text-[#082F27]">
                    {album.title}
                  </h3>

                  {album.description && (
                    <p className="line-clamp-2 text-xs text-gray-500">
                      {album.description}
                    </p>
                  )}

                  <p className="text-xs text-gray-500">
                    {photos.length} photos
                    {album.event_date && ` · ${album.event_date}`}
                  </p>

                  <button
                    className={`${secondary} mt-auto`}
                    disabled={busy}
                    onClick={() => {
                      setSelectedId(album.id);
                      setShowDetails(true);
                    }}
                  >
                    Manage album
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selected && showDetails && (
        <section
          ref={detailsRef}
          className="scroll-mt-6 space-y-5 rounded-2xl border border-[#D8E4DF] bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-[#082F27]">
                {selected.title}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {albumImages.length} photos
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                className={secondary}
                disabled={busy}
                onClick={() => {
                  setError('');
                  setForm({
                    ...selected,
                    event_date: selected.event_date ?? '',
                  });
                }}
              >
                <Pencil size={16} />
                Edit album
              </button>

              <button
                className={`${secondary} text-red-600`}
                disabled={busy}
                onClick={() => {
                  if (!window.confirm('Delete this album?')) {
                    return;
                  }

                  void run(async () => {
                    const result =
                      await deleteGalleryAlbum(selected.id);

                    if ('error' in result) {
                      throw new Error(result.error);
                    }

                    setShowDetails(false);
                  }, 'Album deleted.');
                }}
              >
                <Trash2 size={16} />
                Delete album
              </button>

              <button
                className={secondary}
                aria-label="Close album details"
                disabled={busy}
                onClick={() => setShowDetails(false)}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {albumImages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#B8D3C8] p-10 text-center text-sm text-gray-500">
              No photos in this album yet.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {albumImages.map(image => (
                <div
                  key={image.id}
                  className="overflow-hidden rounded-xl border border-[#D8E4DF]"
                >
                  {image.url ? (
                    <img
                      src={image.url}
                      alt={image.caption || 'Gallery photo'}
                      className="h-40 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-[#F5F8F7]">
                      <ImageIcon className="text-gray-400" />
                    </div>
                  )}

                  <div className="space-y-3 p-3">
                    <p className="truncate text-sm">
                      {image.caption || 'No caption'}
                    </p>

                    <p className="text-xs text-gray-500">
                      {image.is_published && selected.is_published
                        ? 'Visible to public'
                        : image.is_published
                          ? 'Approved — album is private'
                          : 'Private'}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <button
                        className={secondary}
                        title="Edit caption"
                        aria-label="Edit caption"
                        disabled={busy}
                        onClick={() => {
                          setError('');
                          setEditingPhoto({ ...image });
                        }}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        className={secondary}
                        disabled={busy}
                        onClick={() => {
                          if (
                            !image.is_published &&
                            !window.confirm(
                              'Confirm that all required consent to publish this photo has been obtained.'
                            )
                          ) return;

                          void run(async () => {
                            const result = await updateGalleryImage(
                              image.id,
                              image.caption,
                              !image.is_published
                            );

                            if ('error' in result) {
                              throw new Error(result.error);
                            }
                          }, 'Photo visibility updated.');
                        }}
                      >
                        {image.is_published
                          ? <EyeOff size={15} />
                          : <Eye size={15} />}

                        {image.is_published ? 'Hide' : 'Approve'}
                      </button>

                      <button
                        className={`${secondary} text-red-600`}
                        title="Delete photo"
                        aria-label="Delete photo"
                        disabled={busy}
                        onClick={() => {
                          if (
                            !window.confirm(
                              'Permanently delete this photo?'
                            )
                          ) return;

                          void run(async () => {
                            const result =
                              await deleteGalleryImage(image.id);

                            if ('error' in result) {
                              throw new Error(result.error);
                            }
                          }, 'Photo deleted.');
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {form && (
        <dialog
          ref={albumDialog}
          aria-labelledby="album-dialog-title"
          className={dialogStyle}
          onCancel={event => {
            event.preventDefault();
            if (!busy) setForm(null);
          }}
        >
          <form
            className="space-y-5"
            onSubmit={event => {
              event.preventDefault();

              if (
                form.is_published &&
                !albums.find(album => album.id === form.id)
                  ?.is_published &&
                !window.confirm(
                  'Publish this album and its approved photos?'
                )
              ) return;

              void run(async () => {
                const result = await saveGalleryAlbum(form);

                if ('error' in result) {
                  throw new Error(result.error);
                }

                if (result.id) {
                  setSelectedId(result.id);
                }

                setForm(null);
              }, 'Album saved successfully.');
            }}
          >
            <div className="flex justify-between gap-4 border-b border-[#D8E4DF] pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#187055]">
                  Admin Portal
                </p>

                <h2
                  id="album-dialog-title"
                  className="mt-3 text-2xl font-semibold text-[#082F27]"
                >
                  {form.id ? 'Edit album' : 'Create album'}
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  Complete the details below to continue.
                </p>
              </div>

              <button
                type="button"
                aria-label="Close popup"
                disabled={busy}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F8F7] text-[#082F27]"
                onClick={() => setForm(null)}
              >
                <X size={24} />
              </button>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <label className="block space-y-2 text-sm font-medium text-[#082F27]">
              Album name

              <input
                className={field}
                required
                maxLength={150}
                placeholder="Album name"
                value={form.title}
                onChange={event =>
                  setForm({
                    ...form,
                    title: event.target.value,
                  })
                }
              />
            </label>

            <label className="block space-y-2 text-sm font-medium text-[#082F27]">
              Date

              <input
                type="date"
                className={field}
                value={form.event_date}
                onChange={event =>
                  setForm({
                    ...form,
                    event_date: event.target.value,
                  })
                }
              />
            </label>

            <label className="block space-y-2 text-sm font-medium text-[#082F27]">
              Description

              <textarea
                className={field}
                rows={4}
                maxLength={2000}
                placeholder="Album description"
                value={form.description}
                onChange={event =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
              />
            </label>

            {form.id && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-[#187055]"
                  checked={form.is_published}
                  onChange={event =>
                    setForm({
                      ...form,
                      is_published: event.target.checked,
                    })
                  }
                />

                Publish album on the website
              </label>
            )}

            <div className="flex justify-end gap-3 border-t border-[#D8E4DF] pt-5">
              <button
                type="button"
                className={secondary}
                disabled={busy}
                onClick={() => setForm(null)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={primary}
                disabled={busy}
              >
                {busy ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </dialog>
      )}

      {editingPhoto && (
        <dialog
          ref={photoDialog}
          className={dialogStyle}
          aria-labelledby="caption-dialog-title"
          onCancel={event => {
            event.preventDefault();
            if (!busy) setEditingPhoto(null);
          }}
        >
          <form
            className="space-y-4"
            onSubmit={event => {
              event.preventDefault();

              void run(async () => {
                const result = await updateGalleryImage(
                  editingPhoto.id,
                  editingPhoto.caption,
                  editingPhoto.is_published
                );

                if ('error' in result) {
                  throw new Error(result.error);
                }

                setEditingPhoto(null);
              }, 'Caption updated.');
            }}
          >
            <div className="flex items-center justify-between border-b border-[#D8E4DF] pb-4">
              <h2
                id="caption-dialog-title"
                className="text-xl font-semibold text-[#082F27]"
              >
                Edit caption
              </h2>

              <button
                type="button"
                aria-label="Close popup"
                disabled={busy}
                onClick={() => setEditingPhoto(null)}
              >
                <X size={22} />
              </button>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {editingPhoto.url && (
              <img
                src={editingPhoto.url}
                alt={editingPhoto.caption || 'Gallery photo'}
                className="max-h-56 w-full rounded-xl object-contain"
              />
            )}

            <label className="block space-y-2 text-sm font-medium">
              Caption

              <input
                className={field}
                maxLength={500}
                placeholder="Enter photo caption"
                value={editingPhoto.caption}
                onChange={event =>
                  setEditingPhoto({
                    ...editingPhoto,
                    caption: event.target.value,
                  })
                }
              />
            </label>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                className={secondary}
                disabled={busy}
                onClick={() => setEditingPhoto(null)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={primary}
                disabled={busy}
              >
                {busy ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}