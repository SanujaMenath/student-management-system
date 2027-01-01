BEGIN;

CREATE TABLE IF NOT EXISTS public.gallery_albums (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 150),
    description TEXT NOT NULL DEFAULT '',
    event_date DATE,
    is_published BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gallery_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    album_id UUID NOT NULL REFERENCES public.gallery_albums(id)
        ON DELETE RESTRICT,
    storage_path TEXT NOT NULL UNIQUE,
    caption TEXT NOT NULL DEFAULT '',
    is_published BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (storage_path LIKE album_id::text || '/%')
);

CREATE INDEX IF NOT EXISTS gallery_images_album_idx
ON public.gallery_images(album_id);

-- Verify administrator role
CREATE OR REPLACE FUNCTION public.gallery_is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    );
$$;

REVOKE ALL ON FUNCTION public.gallery_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gallery_is_admin()
TO anon, authenticated;

-- Enable row level security
ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.gallery_albums, public.gallery_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE
ON public.gallery_albums, public.gallery_images TO authenticated;

-- Admin permissions
DROP POLICY IF EXISTS "Gallery admin albums" ON public.gallery_albums;

CREATE POLICY "Gallery admin albums"
ON public.gallery_albums
FOR ALL TO authenticated
USING (public.gallery_is_admin())
WITH CHECK (public.gallery_is_admin());

DROP POLICY IF EXISTS "Gallery admin images" ON public.gallery_images;

CREATE POLICY "Gallery admin images"
ON public.gallery_images
FOR ALL TO authenticated
USING (public.gallery_is_admin())
WITH CHECK (public.gallery_is_admin());

-- Public visitors can only view published albums
DROP POLICY IF EXISTS "Gallery public albums" ON public.gallery_albums;

CREATE POLICY "Gallery public albums"
ON public.gallery_albums
FOR SELECT TO anon, authenticated
USING (is_published = true);

-- Photos must be published AND belong to a published album
DROP POLICY IF EXISTS "Gallery public images" ON public.gallery_images;

CREATE POLICY "Gallery public images"
ON public.gallery_images
FOR SELECT TO anon, authenticated
USING (
    is_published = true
    AND EXISTS (
        SELECT 1 FROM public.gallery_albums
        WHERE id = gallery_images.album_id
        AND is_published = true
    )
);

-- Private storage bucket: JPG and PNG, maximum 10 MiB
INSERT INTO storage.buckets (
    id, name, public, file_size_limit, allowed_mime_types
)
VALUES (
    'gallery-images',
    'gallery-images',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Gallery admin storage" ON storage.objects;

CREATE POLICY "Gallery admin storage"
ON storage.objects
FOR ALL TO authenticated
USING (
    bucket_id = 'gallery-images'
    AND public.gallery_is_admin()
)
WITH CHECK (
    bucket_id = 'gallery-images'
    AND public.gallery_is_admin()
);

DROP POLICY IF EXISTS "Gallery public storage" ON storage.objects;

CREATE POLICY "Gallery public storage"
ON storage.objects
FOR SELECT TO anon, authenticated
USING (
    bucket_id = 'gallery-images'
    AND EXISTS (
        SELECT 1
        FROM public.gallery_images gi
        JOIN public.gallery_albums ga ON ga.id = gi.album_id
        WHERE gi.storage_path = storage.objects.name
        AND gi.is_published = true
        AND ga.is_published = true
    )
);

-- Prevent other permissive storage policies from exposing draft photos.
DROP POLICY IF EXISTS "Gallery storage read restriction" ON storage.objects;

CREATE POLICY "Gallery storage read restriction"
ON storage.objects AS RESTRICTIVE
FOR SELECT TO anon, authenticated
USING (
    bucket_id <> 'gallery-images'
    OR public.gallery_is_admin()
    OR EXISTS (
        SELECT 1
        FROM public.gallery_images gi
        JOIN public.gallery_albums ga ON ga.id = gi.album_id
        WHERE gi.storage_path = storage.objects.name
        AND gi.is_published = true
        AND ga.is_published = true
    )
);

DROP POLICY IF EXISTS "Gallery storage write restriction" ON storage.objects;

CREATE POLICY "Gallery storage write restriction"
ON storage.objects AS RESTRICTIVE
FOR INSERT TO anon, authenticated
WITH CHECK (
    bucket_id <> 'gallery-images'
    OR public.gallery_is_admin()
);

DROP POLICY IF EXISTS "Gallery storage update restriction" ON storage.objects;

CREATE POLICY "Gallery storage update restriction"
ON storage.objects AS RESTRICTIVE
FOR UPDATE TO anon, authenticated
USING (bucket_id <> 'gallery-images' OR public.gallery_is_admin())
WITH CHECK (bucket_id <> 'gallery-images' OR public.gallery_is_admin());

DROP POLICY IF EXISTS "Gallery storage delete restriction" ON storage.objects;

CREATE POLICY "Gallery storage delete restriction"
ON storage.objects AS RESTRICTIVE
FOR DELETE TO anon, authenticated
USING (bucket_id <> 'gallery-images' OR public.gallery_is_admin());

COMMIT;