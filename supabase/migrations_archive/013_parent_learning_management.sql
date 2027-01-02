-- ============================================================================
-- Migration: 013_parent_learning_management.sql
-- Module: Parent - Learning Management
-- Purpose:
--   1. Add focused, idempotent indexes for parent child/class lookups.
--   2. Separate parent, staff, and admin read policies for learning materials.
--   3. Reassert storage read access for only authorized users.
--
-- This migration uses the shared public.learning_materials table and
-- learning-materials storage bucket created by 010_staff_learning_management.sql.
-- ============================================================================

-- The 010 migration must be applied before this migration.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename = 'learning_materials'
  ) THEN
    RAISE EXCEPTION
      'Migration 010_staff_learning_management.sql must be applied before migration 013_parent_learning_management.sql';
  END IF;
END
$$;

-- Performance for parent student lookups and child/class scoping.
CREATE INDEX IF NOT EXISTS idx_students_parent_class
  ON public.students(parent_id, class_id);

-- Public table read policies.
ALTER TABLE public.learning_materials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff and Parents can view class learning materials"
  ON public.learning_materials;
DROP POLICY IF EXISTS "Admins can view all learning materials"
  ON public.learning_materials;
DROP POLICY IF EXISTS "Staff can view assigned class learning materials"
  ON public.learning_materials;
DROP POLICY IF EXISTS "Parents can view enrolled class learning materials"
  ON public.learning_materials;

CREATE POLICY "Admins can view all learning materials"
  ON public.learning_materials
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Staff can view assigned class learning materials"
  ON public.learning_materials
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.classes c
      JOIN public.staff st ON st.id = c.teacher_id
      WHERE c.id = learning_materials.class_id
        AND st.profile_id = auth.uid()
    )
  );

CREATE POLICY "Parents can view enrolled class learning materials"
  ON public.learning_materials
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.students s
      WHERE s.parent_id = auth.uid()
        AND s.class_id = learning_materials.class_id
    )
  );

-- Reassert private storage read access using the database record and role checks.
DROP POLICY IF EXISTS "Authenticated users can read authorized learning materials"
  ON storage.objects;
DROP POLICY IF EXISTS "Users can read authorized learning materials"
  ON storage.objects;

CREATE POLICY "Users can read authorized learning materials"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'learning-materials'
    AND EXISTS (
      SELECT 1
      FROM public.learning_materials lm
      WHERE lm.storage_path = storage.objects.name
        AND (
          EXISTS (
            SELECT 1
            FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role = 'admin'
          )
          OR EXISTS (
            SELECT 1
            FROM public.classes c
            JOIN public.staff st ON st.id = c.teacher_id
            WHERE c.id = lm.class_id
              AND st.profile_id = auth.uid()
          )
          OR EXISTS (
            SELECT 1
            FROM public.students s
            WHERE s.parent_id = auth.uid()
              AND s.class_id = lm.class_id
          )
        )
    )
  );
