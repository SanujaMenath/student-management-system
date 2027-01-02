-- ============================================================================
-- 0003_classes_staff_and_students.sql
-- Staff directory, classrooms, students, developmental progress, update requests
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Staff directory (id is a human-readable TEXT code such as STF-018)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.staff (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  assigned_class TEXT,
  contact TEXT NOT NULL,
  status public.staff_status NOT NULL DEFAULT 'Active',
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_profile_id
  ON public.staff(profile_id)
  WHERE profile_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_staff_status ON public.staff(status);
CREATE INDEX IF NOT EXISTS idx_staff_assigned_class ON public.staff(assigned_class);

DROP TRIGGER IF EXISTS trg_staff_updated_at ON public.staff;
CREATE TRIGGER trg_staff_updated_at
  BEFORE UPDATE ON public.staff
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Classes (BIGSERIAL PK; teacher_id references public.staff(text))
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.classes (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  room_number TEXT,
  capacity INTEGER NOT NULL DEFAULT 20 CHECK (capacity > 0),
  age_group TEXT,
  schedule TEXT DEFAULT '8:00 AM – 12:00 PM',
  teacher_id TEXT REFERENCES public.staff(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_classes_teacher_id ON public.classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_classes_name ON public.classes(name);

DROP TRIGGER IF EXISTS trg_classes_updated_at ON public.classes;
CREATE TRIGGER trg_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Students
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_number TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender TEXT NOT NULL,
  blood_group TEXT,
  allergies TEXT,
  emergency_contact TEXT NOT NULL,
  class_id BIGINT REFERENCES public.classes(id) ON DELETE SET NULL,
  parent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'Active'
    CHECK (status IN ('Active', 'Needs attention', 'Inactive', 'Graduated')),
  photo_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_students_class_id
  ON public.students(class_id)
  WHERE class_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_students_parent_id ON public.students(parent_id);
CREATE INDEX IF NOT EXISTS idx_students_parent_class ON public.students(parent_id, class_id);
CREATE INDEX IF NOT EXISTS idx_students_status ON public.students(status);
CREATE INDEX IF NOT EXISTS idx_students_admission_number ON public.students(admission_number);

DROP TRIGGER IF EXISTS trg_students_updated_at ON public.students;
CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Student developmental progress records
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  learning_area TEXT NOT NULL CHECK (
    learning_area IN (
      'Language and literacy',
      'Numeracy',
      'Creative activities',
      'Social development',
      'Physical development'
    )
  ),
  progress_level TEXT NOT NULL CHECK (
    progress_level IN (
      'Excellent progress',
      'Developing well',
      'Needs reading support'
    )
  ),
  teacher_note TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_progress_student_id
  ON public.student_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_staff_id
  ON public.student_progress(staff_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_student_recorded
  ON public.student_progress(student_id, recorded_at DESC);

-- ----------------------------------------------------------------------------
-- Parent "Request update" records
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profile_update_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 5 AND 500),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Done')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_profile_update_requests_status
  ON public.profile_update_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profile_update_requests_parent
  ON public.profile_update_requests(parent_id);
CREATE INDEX IF NOT EXISTS idx_profile_update_requests_student
  ON public.profile_update_requests(student_id);

-- Compatibility alias required by the consolidated schema naming.
CREATE OR REPLACE VIEW public.update_requests
WITH (security_invoker = true)
AS SELECT * FROM public.profile_update_requests;

-- No attendance table exists: attendance reporting is intentionally disabled
-- by the current application (REPORTS_NOT_READY).
