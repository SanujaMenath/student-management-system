-- 1. Fee Structures Table
CREATE TABLE IF NOT EXISTS public.fee_structures (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  class_id BIGINT REFERENCES public.classes(id) ON DELETE SET NULL,
  term TEXT NOT NULL,
  billing_month TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  due_date DATE NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fee_structures_class_id
  ON public.fee_structures(class_id);

CREATE INDEX IF NOT EXISTS idx_fee_structures_active
  ON public.fee_structures(is_active, due_date);

-- 2. Receipt + structure tracking on invoices
ALTER TABLE public.fee_invoices
  ADD COLUMN IF NOT EXISTS fee_structure_id BIGINT REFERENCES public.fee_structures(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS receipt_number TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_fee_invoices_receipt_number
  ON public.fee_invoices(receipt_number)
  WHERE receipt_number IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_fee_invoices_structure_student
  ON public.fee_invoices(fee_structure_id, student_id)
  WHERE fee_structure_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_fee_invoices_status_due
  ON public.fee_invoices(status, due_date);

-- 3. Row Level Security (using is_admin() to avoid 42P17 recursion)
ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage fee structures" ON public.fee_structures;
CREATE POLICY "Admins manage fee structures"
  ON public.fee_structures FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Staff can view fee structures" ON public.fee_structures;
CREATE POLICY "Staff can view fee structures"
  ON public.fee_structures FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'staff'
    )
  );

-- 4. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';