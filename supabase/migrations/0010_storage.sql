-- ============================================================================
-- 0010_storage.sql
-- Exact storage buckets + storage.objects RLS policies
-- ============================================================================
-- Buckets:
--   student-photos      private  2 MB   jpeg/png/webp
--   learning-materials  private 25 MB   PDF/Office/ODF/RTF/TXT/CSV/images/video
--   gallery-images      private 10 MB   jpeg/png
--   admission-forms     public   5 MB   PDF
--   career-cvs          private  5 MB   PDF/DOC/DOCX
--   incident-attachments private 5 MB   PDF/JPEG/PNG/WEBP
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Create or reconfigure the canonical buckets (idempotent)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'student-photos',
    'student-photos',
    false,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'learning-materials',
    'learning-materials',
    false,
    26214400,
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.oasis.opendocument.text',
      'application/rtf',
      'text/rtf',
      'text/plain',
      'text/csv',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'video/mp4',
      'video/webm',
      'video/quicktime',
      'video/x-msvideo',
      'video/x-matroska'
    ]
  ),
  (
    'gallery-images',
    'gallery-images',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png']
  ),
  (
    'admission-forms',
    'admission-forms',
    true,
    5242880,
    ARRAY['application/pdf']
  ),
  (
    'career-cvs',
    'career-cvs',
    false,
    5242880,
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'incident-attachments',
    'incident-attachments',
    false,
    5242880,
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- 2. Drop legacy/current storage policy names so re-runs stay clean
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Parents upload own child photo" ON storage.objects;
DROP POLICY IF EXISTS "Parents and admins read child photos" ON storage.objects;
DROP POLICY IF EXISTS "Parents delete own child photo" ON storage.objects;
DROP POLICY IF EXISTS "Student photos: parent upload own child" ON storage.objects;
DROP POLICY IF EXISTS "Student photos: parent/admin read" ON storage.objects;
DROP POLICY IF EXISTS "Student photos: parent/admin delete" ON storage.objects;

DROP POLICY IF EXISTS "Authenticated users can read authorized learning materials" ON storage.objects;
DROP POLICY IF EXISTS "Users can read authorized learning materials" ON storage.objects;
DROP POLICY IF EXISTS "Staff can upload learning materials to assigned class" ON storage.objects;
DROP POLICY IF EXISTS "Staff can delete own class learning materials" ON storage.objects;
DROP POLICY IF EXISTS "Learning materials: authorized read" ON storage.objects;
DROP POLICY IF EXISTS "Learning materials: staff/admin upload" ON storage.objects;
DROP POLICY IF EXISTS "Learning materials: staff/admin delete" ON storage.objects;

DROP POLICY IF EXISTS "Gallery admin storage" ON storage.objects;
DROP POLICY IF EXISTS "Gallery public storage" ON storage.objects;
DROP POLICY IF EXISTS "Gallery storage read restriction" ON storage.objects;
DROP POLICY IF EXISTS "Gallery storage write restriction" ON storage.objects;
DROP POLICY IF EXISTS "Gallery storage update restriction" ON storage.objects;
DROP POLICY IF EXISTS "Gallery storage delete restriction" ON storage.objects;
DROP POLICY IF EXISTS "Gallery images: admin manage files" ON storage.objects;
DROP POLICY IF EXISTS "Gallery images: public read published" ON storage.objects;
DROP POLICY IF EXISTS "Gallery images: restrict read" ON storage.objects;
DROP POLICY IF EXISTS "Gallery images: restrict insert" ON storage.objects;
DROP POLICY IF EXISTS "Gallery images: restrict update" ON storage.objects;
DROP POLICY IF EXISTS "Gallery images: restrict delete" ON storage.objects;

DROP POLICY IF EXISTS "Admission forms are listable" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload admission forms" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete admission form files" ON storage.objects;
DROP POLICY IF EXISTS "Admission forms: public read" ON storage.objects;
DROP POLICY IF EXISTS "Admission forms: admins manage files" ON storage.objects;

DROP POLICY IF EXISTS "Admins can access career CV files" ON storage.objects;
DROP POLICY IF EXISTS "Career CVs: admins manage files" ON storage.objects;

-- Clean up legacy incident-attachment policy names; the scoped policies are
-- recreated in section 8 below.
DROP POLICY IF EXISTS "Authorized users can read incident attachments" ON storage.objects;
DROP POLICY IF EXISTS "Staff and Admin can upload incident attachments" ON storage.objects;
DROP POLICY IF EXISTS "Staff and Admin can delete incident attachments" ON storage.objects;
DROP POLICY IF EXISTS "Incident attachments: staff/admin read" ON storage.objects;
DROP POLICY IF EXISTS "Incident attachments: staff/admin upload" ON storage.objects;
DROP POLICY IF EXISTS "Incident attachments: admin delete" ON storage.objects;

-- ----------------------------------------------------------------------------
-- 3. student-photos (private) — path: <student_id>/<timestamp>.<ext>
-- ----------------------------------------------------------------------------
CREATE POLICY "Student photos: parent upload own child"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'student-photos'
    AND EXISTS (
      SELECT 1
      FROM public.students s
      WHERE s.id::text = (storage.foldername(name))[1]
        AND s.parent_id = auth.uid()
    )
  );

CREATE POLICY "Student photos: parent/admin read"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'student-photos'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.students s
        WHERE s.id::text = (storage.foldername(name))[1]
          AND s.parent_id = auth.uid()
      )
    )
  );

CREATE POLICY "Student photos: parent/admin delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'student-photos'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.students s
        WHERE s.id::text = (storage.foldername(name))[1]
          AND s.parent_id = auth.uid()
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 4. learning-materials (private)
--    path: classes/<class_id>/<uploader_profile_id>/<file_uuid>.<ext>
-- ----------------------------------------------------------------------------
CREATE POLICY "Learning materials: authorized read"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'learning-materials'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.learning_materials lm
        WHERE lm.storage_path = storage.objects.name
      )
    )
  );

CREATE POLICY "Learning materials: staff/admin upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'learning-materials'
    AND public.get_uploader_id_from_storage_path(name) = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.classes c
      WHERE c.id = public.get_class_id_from_storage_path(name)
    )
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.classes c
        JOIN public.staff st ON st.id = c.teacher_id
        WHERE st.profile_id = auth.uid()
          AND c.id = public.get_class_id_from_storage_path(name)
      )
    )
  );

CREATE POLICY "Learning materials: staff/admin delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'learning-materials'
    AND (
      public.is_admin()
      OR (
        public.get_uploader_id_from_storage_path(name) = auth.uid()
        AND EXISTS (
          SELECT 1
          FROM public.classes c
          JOIN public.staff st ON st.id = c.teacher_id
          WHERE st.profile_id = auth.uid()
            AND c.id = public.get_class_id_from_storage_path(name)
        )
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 5. gallery-images (private bucket, published files publicly readable)
--    path: <album_id>/<image_uuid>.<jpg|png>
-- ----------------------------------------------------------------------------
CREATE POLICY "Gallery images: admin manage files"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'gallery-images'
    AND public.gallery_is_admin()
  )
  WITH CHECK (
    bucket_id = 'gallery-images'
    AND public.gallery_is_admin()
  );

CREATE POLICY "Gallery images: public read published"
  ON storage.objects FOR SELECT TO anon, authenticated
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

CREATE POLICY "Gallery images: restrict read"
  ON storage.objects AS RESTRICTIVE FOR SELECT TO anon, authenticated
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

CREATE POLICY "Gallery images: restrict insert"
  ON storage.objects AS RESTRICTIVE FOR INSERT TO anon, authenticated
  WITH CHECK (
    bucket_id <> 'gallery-images'
    OR public.gallery_is_admin()
  );

CREATE POLICY "Gallery images: restrict update"
  ON storage.objects AS RESTRICTIVE FOR UPDATE TO anon, authenticated
  USING (bucket_id <> 'gallery-images' OR public.gallery_is_admin())
  WITH CHECK (bucket_id <> 'gallery-images' OR public.gallery_is_admin());

CREATE POLICY "Gallery images: restrict delete"
  ON storage.objects AS RESTRICTIVE FOR DELETE TO anon, authenticated
  USING (bucket_id <> 'gallery-images' OR public.gallery_is_admin());

-- ----------------------------------------------------------------------------
-- 6. admission-forms (public bucket) — forms/<file>.pdf
-- ----------------------------------------------------------------------------
CREATE POLICY "Admission forms: public read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'admission-forms');

CREATE POLICY "Admission forms: admins manage files"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'admission-forms'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'admission-forms'
    AND public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 7. career-cvs (private) — admins/service role only
-- ----------------------------------------------------------------------------
CREATE POLICY "Career CVs: admins manage files"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'career-cvs'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'career-cvs'
    AND public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 8. incident-attachments (private)
--    path: incidents/<reporter_profile_id>/<file_uuid>.<ext>
-- ----------------------------------------------------------------------------
CREATE POLICY "Incident attachments: staff/admin upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'incident-attachments'
    AND public.get_my_role() IN ('staff'::public.user_role, 'admin'::public.user_role)
    AND (storage.foldername(name))[1] = 'incidents'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

CREATE POLICY "Incident attachments: staff/admin read"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'incident-attachments'
    AND (
      public.is_admin()
      OR (
        public.get_my_role() = 'staff'::public.user_role
        AND (storage.foldername(name))[2] = auth.uid()::text
      )
    )
  );

CREATE POLICY "Incident attachments: admin delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'incident-attachments'
    AND public.is_admin()
  );

NOTIFY pgrst, 'reload schema';
