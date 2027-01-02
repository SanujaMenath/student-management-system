-- ============================================================================
-- 0008_gallery_and_reports.sql
-- Gallery albums/images, report history, and reporting indexes
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Public gallery albums
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gallery_albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 150),
  description TEXT NOT NULL DEFAULT '',
  event_date DATE,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_albums_published
  ON public.gallery_albums(is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gallery_albums_event_date
  ON public.gallery_albums(event_date DESC);

DROP TRIGGER IF EXISTS trg_gallery_albums_updated_at ON public.gallery_albums;
CREATE TRIGGER trg_gallery_albums_updated_at
  BEFORE UPDATE ON public.gallery_albums
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Gallery images (storage path = <album_id>/<uuid>.<jpg|png>)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gallery_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID NOT NULL REFERENCES public.gallery_albums(id) ON DELETE RESTRICT,
  storage_path TEXT NOT NULL UNIQUE,
  caption TEXT NOT NULL DEFAULT '' CHECK (char_length(caption) <= 500),
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT gallery_images_path_prefix_check
    CHECK (storage_path LIKE album_id::text || '/%')
);

CREATE INDEX IF NOT EXISTS idx_gallery_images_album_id
  ON public.gallery_images(album_id);
CREATE INDEX IF NOT EXISTS idx_gallery_images_published
  ON public.gallery_images(is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gallery_images_storage_path
  ON public.gallery_images(storage_path);

DROP TRIGGER IF EXISTS trg_gallery_images_updated_at ON public.gallery_images;
CREATE TRIGGER trg_gallery_images_updated_at
  BEFORE UPDATE ON public.gallery_images
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Report export history (metadata only; PDF/CSV generated on demand)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.report_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type TEXT NOT NULL CHECK (
    report_type IN (
      'enrollment',
      'admission',
      'fee',
      'outstanding',
      'attendance',
      'capacity'
    )
  ),
  export_format TEXT NOT NULL CHECK (export_format IN ('csv', 'pdf')),
  file_name TEXT NOT NULL,
  from_date DATE,
  to_date DATE,
  class_id BIGINT REFERENCES public.classes(id) ON DELETE SET NULL,
  generated_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT report_history_valid_date_range CHECK (
    (from_date IS NULL AND to_date IS NULL)
    OR (from_date IS NOT NULL AND to_date IS NOT NULL AND from_date <= to_date)
  )
);

CREATE INDEX IF NOT EXISTS idx_report_history_generated_at
  ON public.report_history(generated_at DESC);
CREATE INDEX IF NOT EXISTS idx_report_history_generated_by
  ON public.report_history(generated_by);
CREATE INDEX IF NOT EXISTS idx_report_history_report_type
  ON public.report_history(report_type);
CREATE INDEX IF NOT EXISTS idx_report_history_class_id
  ON public.report_history(class_id)
  WHERE class_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- Reporting / dashboard query indexes (idempotent)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_fee_invoices_created_at
  ON public.fee_invoices(created_at);
CREATE INDEX IF NOT EXISTS idx_fee_invoices_paid_at
  ON public.fee_invoices(paid_at)
  WHERE paid_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fee_invoices_student_id
  ON public.fee_invoices(student_id);
CREATE INDEX IF NOT EXISTS idx_students_class_id
  ON public.students(class_id)
  WHERE class_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_admissions_created_at
  ON public.admissions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_status
  ON public.events(status);
