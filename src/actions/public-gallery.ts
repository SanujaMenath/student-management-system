'use server';

import { createClient } from '@supabase/supabase-js';

export type PublicGalleryPhoto = {
  id: string;
  caption: string;
  url: string;
};

export type PublicGalleryAlbum = {
  id: string;
  title: string;
  description: string;
  event_date: string | null;
  photos: PublicGalleryPhoto[];
};

export async function getPublicGallery(): Promise<
  { albums: PublicGalleryAlbum[] } | { error: string }
> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );

  const { data: albums, error: albumError } = await supabase
    .from('gallery_albums')
    .select('id, title, description, event_date')
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  if (albumError) {
    return { error: 'Unable to load gallery albums.' };
  }

  if (!albums || albums.length === 0) {
    return { albums: [] };
  }

  const { data: photos, error: photoError } = await supabase
    .from('gallery_images')
    .select('id, album_id, storage_path, caption')
    .eq('is_published', true)
    .in('album_id', albums.map(album => album.id))
    .order('created_at', { ascending: false });

  if (photoError) {
    return { error: 'Unable to load gallery photos.' };
  }

  if (!photos || photos.length === 0) {
    return { albums: [] };
  }

  const { data: signedUrls, error: signedError } =
    await supabase.storage
      .from('gallery-images')
      .createSignedUrls(
        photos.map(photo => photo.storage_path),
        300
      );

  if (signedError) {
    return { error: 'Unable to display gallery photos.' };
  }

  const urlMap = new Map<string, string>();

  for (const item of signedUrls ?? []) {
    if (item.path && item.signedUrl) {
      urlMap.set(item.path, item.signedUrl);
    }
  }

  const result: PublicGalleryAlbum[] = albums
    .map(album => ({
      id: album.id,
      title: album.title,
      description: album.description,
      event_date: album.event_date,
      photos: photos
        .filter(photo => photo.album_id === album.id)
        .map(photo => ({
          id: photo.id,
          caption: photo.caption,
          url: urlMap.get(photo.storage_path) ?? '',
        }))
        .filter(photo => photo.url !== ''),
    }))
    .filter(album => album.photos.length > 0);

  return { albums: result };
}