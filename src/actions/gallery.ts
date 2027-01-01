'use server';

import { requireAdminContext } from '@/lib/auth/guards';

const BUCKET = 'gallery-images';

export type GalleryAlbum = {
  id: string;
  title: string;
  description: string;
  event_date: string | null;
  is_published: boolean;
  created_at: string;
};

export type GalleryImage = {
  id: string;
  album_id: string;
  storage_path: string;
  caption: string;
  is_published: boolean;
  created_at: string;
  url: string;
};

export async function getAdminGallery(): Promise<
  { albums: GalleryAlbum[]; images: GalleryImage[] } |
  { error: string }
> {
  const auth = await requireAdminContext();

  if ('error' in auth) return { error: auth.error };

  const { supabase } = auth;

  const [albums, images] = await Promise.all([
    supabase.from('gallery_albums')
      .select('*')
      .order('created_at', { ascending: false }),

    supabase.from('gallery_images')
      .select('*')
      .order('created_at', { ascending: false }),
  ]);

  if (albums.error) return { error: albums.error.message };
  if (images.error) return { error: images.error.message };

  const rows = (images.data ?? []) as Omit<GalleryImage, 'url'>[];
  const urls = new Map<string, string>();

  if (rows.length > 0) {
    const signed = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(
        rows.map(image => image.storage_path),
        3600
      );

    if (signed.error) return { error: signed.error.message };

    for (const item of signed.data ?? []) {
      if (item.path && item.signedUrl) {
        urls.set(item.path, item.signedUrl);
      }
    }
  }

  return {
    albums: (albums.data ?? []) as GalleryAlbum[],
    images: rows.map(image => ({
      ...image,
      url: urls.get(image.storage_path) ?? '',
    })),
  };
}

export async function saveGalleryAlbum(input: {
  id?: string;
  title: string;
  description: string;
  event_date: string;
  is_published: boolean;
}) {
  const auth = await requireAdminContext();

  if ('error' in auth) return { error: auth.error };

  const title = input.title.trim();

  if (!title || title.length > 150) {
    return { error: 'Enter a valid album title.' };
  }

  if (input.description.length > 2000) {
    return { error: 'Description is too long.' };
  }

  const payload = {
    title,
    description: input.description.trim(),
    event_date: input.event_date || null,
    is_published: input.is_published === true,
  };

  const query = input.id
    ? auth.supabase.from('gallery_albums')
        .update(payload)
        .eq('id', input.id)
    : auth.supabase.from('gallery_albums')
        .insert({ ...payload, is_published: false });

  const { data, error } = await query.select('id').single();

  if (error) return { error: error.message };

  return { success: true, id: data.id as string };
}

export async function registerGalleryImage(
  albumId: string,
  storagePath: string
) {
  const auth = await requireAdminContext();

  if ('error' in auth) return { error: auth.error };

  const prefix = `${albumId}/`;
  const filename = storagePath.slice(prefix.length);

  if (
    !storagePath.startsWith(prefix) ||
    !/^[0-9a-f-]{36}\.(jpg|png)$/.test(filename)
  ) {
    return { error: 'Invalid image storage path.' };
  }

  const { data: files, error: storageError } =
    await auth.supabase.storage
      .from(BUCKET)
      .list(albumId, { search: filename });

  if (storageError || !files?.some(file => file.name === filename)) {
    return { error: 'Uploaded image could not be found.' };
  }

  const { error } = await auth.supabase
    .from('gallery_images')
    .insert({
      album_id: albumId,
      storage_path: storagePath,
      caption: '',
      is_published: false,
    });

  if (error) return { error: error.message };

  return { success: true };
}

export async function updateGalleryImage(
  id: string,
  caption: string,
  published: boolean
) {
  const auth = await requireAdminContext();

  if ('error' in auth) return { error: auth.error };

  if (caption.length > 500) {
    return { error: 'Caption is too long.' };
  }

  const { error } = await auth.supabase
    .from('gallery_images')
    .update({
      caption: caption.trim(),
      is_published: published === true,
    })
    .eq('id', id)
    .select('id')
    .single();

  if (error) return { error: error.message };

  return { success: true };
}

export async function deleteGalleryImage(id: string) {
  const auth = await requireAdminContext();

  if ('error' in auth) return { error: auth.error };

  const { supabase } = auth;

  const { data, error } = await supabase
    .from('gallery_images')
    .select('storage_path')
    .eq('id', id)
    .single();

  if (error) return { error: error.message };

  // Hide the photo before removing the physical file.
  const hidden = await supabase
    .from('gallery_images')
    .update({ is_published: false })
    .eq('id', id);

  if (hidden.error) return { error: hidden.error.message };

  const removed = await supabase.storage
    .from(BUCKET)
    .remove([data.storage_path]);

  if (removed.error) return { error: removed.error.message };

  const deleted = await supabase
    .from('gallery_images')
    .delete()
    .eq('id', id);

  if (deleted.error) return { error: deleted.error.message };

  return { success: true };
}

export async function deleteGalleryAlbum(id: string) {
  const auth = await requireAdminContext();

  if ('error' in auth) return { error: auth.error };

  const { data, error } = await auth.supabase
    .from('gallery_images')
    .select('id')
    .eq('album_id', id)
    .limit(1);

  if (error) return { error: error.message };

  if (data && data.length > 0) {
    return { error: 'Delete the photos in this album first.' };
  }

  const removed = await auth.supabase
    .from('gallery_albums')
    .delete()
    .eq('id', id);

  if (removed.error) return { error: removed.error.message };

  return { success: true };
}