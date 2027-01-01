-- 1. Create Enums for Staff Status and Role
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'staff_status') THEN
    CREATE TYPE public.staff_status AS ENUM ('Active', 'On leave', 'Inactive');
  END IF;
END$$;

-- 2. Create Staff Table
CREATE TABLE IF NOT EXISTS public.staff (
  id TEXT PRIMARY KEY, -- e.g. STF-018
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  assigned_class TEXT,
  contact TEXT NOT NULL,
  status public.staff_status NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
DROP POLICY IF EXISTS "Authenticated users can view staff" ON public.staff;
CREATE POLICY "Authenticated users can view staff"
  ON public.staff FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can modify staff" ON public.staff;
CREATE POLICY "Admins can modify staff"
  ON public.staff FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can delete staff" ON public.staff;
CREATE POLICY "Admins can delete staff"
  ON public.staff FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_staff_status ON public.staff(status);

-- 6. Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.set_staff_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_staff_updated_at ON public.staff;
CREATE TRIGGER trg_staff_updated_at
  BEFORE UPDATE ON public.staff
  FOR EACH ROW
  EXECUTE FUNCTION public.set_staff_updated_at();