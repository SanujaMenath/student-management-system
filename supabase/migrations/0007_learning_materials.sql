-- ============================================================================
-- 0007_learning_materials.sql
-- Class learning materials + safe storage path parser helpers
-- ============================================================================
-- Path convention: classes/<class_id>/<uploader_profile_id>/<file_uuid>.<ext>
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Safe storage path parser helpers (support up to 19-digit BIGINTs)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_class_id_from_storage_path(object_path text)
RETURNS bigint
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  matches text[];
  parsed_id bigint;
BEGIN
  IF object_path IS NULL THEN
    RETURN NULL;
  END IF;

  matches := regexp_match(
    object_path,
    '^classes/([0-9]{1,19})/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/[^/]+$'
  );
  IF matches IS NULL THEN
    RETURN NULL;
  END IF;

  BEGIN
    parsed_id := matches[1]::bigint;
    RETURN parsed_id;
  EXCEPTION
    WHEN numeric_value_out_of_range OR invalid_text_representation THEN
      RETURN NULL;
  END;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_uploader_id_from_storage_path(object_path text)
RETURNS uuid
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  matches text[];
  parsed_uuid uuid;
BEGIN
  IF object_path IS NULL THEN
    RETURN NULL;
  END IF;

  matches := regexp_match(
    object_path,
    '^classes/[0-9]{1,19}/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})/[^/]+$'
  );
  IF matches IS NULL THEN
    RETURN NULL;
  END IF;

  BEGIN
    parsed_uuid := matches[1]::uuid;
    RETURN parsed_uuid;
  EXCEPTION
    WHEN invalid_text_representation THEN
      RETURN NULL;
  END;
END;
$$;

-- ----------------------------------------------------------------------------
-- Learning materials metadata
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  subject TEXT NOT NULL,
  class_id BIGINT NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0),
  file_type TEXT NOT NULL CHECK (file_type IN ('PDF', 'Document', 'Video', 'Image', 'Other')),
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_storage_path_class_id CHECK (
    public.get_class_id_from_storage_path(storage_path) IS NOT NULL
    AND public.get_class_id_from_storage_path(storage_path) = class_id
  ),
  CONSTRAINT check_storage_path_uploader_id CHECK (
    public.get_uploader_id_from_storage_path(storage_path) IS NOT NULL
    AND public.get_uploader_id_from_storage_path(storage_path) = uploaded_by
  )
);

CREATE INDEX IF NOT EXISTS idx_learning_materials_class_id
  ON public.learning_materials(class_id);
CREATE INDEX IF NOT EXISTS idx_learning_materials_subject
  ON public.learning_materials(subject);
CREATE INDEX IF NOT EXISTS idx_learning_materials_uploaded_by
  ON public.learning_materials(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_learning_materials_storage_path
  ON public.learning_materials(storage_path);
CREATE INDEX IF NOT EXISTS idx_learning_materials_class_created
  ON public.learning_materials(class_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_learning_materials_updated_at ON public.learning_materials;
CREATE TRIGGER trg_learning_materials_updated_at
  BEFORE UPDATE ON public.learning_materials
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Developmental progress lives in public.student_progress (0003). The learning
-- materials module does not use a separate progress table.
