-- ============================================================================
-- 0004_admissions_and_careers.sql
-- Public admissions applications, downloadable admission forms, career applications
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Admissions applications (public website form + admin review)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admissions (
  id BIGSERIAL PRIMARY KEY,
  child_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  program TEXT NOT NULL,
  parent_name TEXT NOT NULL,
  parent_phone TEXT NOT NULL,
  parent_email TEXT,
  status TEXT NOT NULL DEFAULT 'Pending Review'
    CHECK (status IN ('Pending Review', 'Interview Scheduled', 'Approved', 'Rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admissions_status
  ON public.admissions(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admissions_created_at
  ON public.admissions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admissions_parent_email
  ON public.admissions(parent_email)
  WHERE parent_email IS NOT NULL;

DROP TRIGGER IF EXISTS trg_admissions_updated_at ON public.admissions;
CREATE TRIGGER trg_admissions_updated_at
  BEFORE UPDATE ON public.admissions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Current downloadable admission form metadata (PDF stored in public bucket)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admission_forms (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL UNIQUE,
  file_size INTEGER CHECK (file_size IS NULL OR file_size > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admission_forms_created_at
  ON public.admission_forms(created_at DESC);

-- ----------------------------------------------------------------------------
-- Career applications (CV stored privately in career-cvs bucket)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.career_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  position TEXT NOT NULL,
  cover_message TEXT NOT NULL,
  cv_storage_path TEXT,
  cv_original_name TEXT,
  cv_mime_type TEXT,
  cv_size_bytes INTEGER CHECK (cv_size_bytes IS NULL OR cv_size_bytes > 0),
  status TEXT NOT NULL DEFAULT 'Pending Review'
    CHECK (status IN ('Pending Review', 'In Review', 'Interview Scheduled', 'Approved', 'Rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_career_applications_status
  ON public.career_applications(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_career_applications_email
  ON public.career_applications(email);
CREATE INDEX IF NOT EXISTS idx_career_applications_created_at
  ON public.career_applications(created_at DESC);

DROP TRIGGER IF EXISTS trg_career_applications_updated_at ON public.career_applications;
CREATE TRIGGER trg_career_applications_updated_at
  BEFORE UPDATE ON public.career_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();
