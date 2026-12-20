-- ==============================================================================
-- Migration 013: Admin Fee Management (Member 3)
-- ==============================================================================
-- Purpose:
--   1. Create public.fee_structures to define reusable fee plans
--      (e.g. "Term 1 Tuition" for a class or for all classes).
--   2. Add receipt tracking columns to public.fee_invoices so that admins can
--      record manual (cash / bank transfer) payments and issue receipts.
--   3. Enable RLS: admins manage fee structures, staff can read them.
--
-- Idempotent: safe to re-run (IF NOT EXISTS / DROP POLICY IF EXISTS).
-- ==============================================================================

-- 1. Fee Structures Table
CREATE TABLE IF NOT EXISTS public.fee_structures (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,                                   -- e.g. 'Term 1 Tuition'
  class_id BIGINT REFERENCES public.classes(id) ON DELETE SET NULL, -- NULL = all classes
  term TEXT NOT NULL,                                   -- 'Term 1', 'Term 2', 'Term 3'
  billing_month TEXT NOT NULL,                          -- e.g. 'January 2027'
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

-- Prevent generating the same structure twice for one student
CREATE UNIQUE INDEX IF NOT EXISTS idx_fee_invoices_structure_student
  ON public.fee_invoices(fee_structure_id, student_id)
  WHERE fee_structure_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_fee_invoices_status_due
  ON public.fee_invoices(status, due_date);

-- 3. Row Level Security
ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage fee structures" ON public.fee_structures;
CREATE POLICY "Admins manage fee structures"
  ON public.fee_structures FOR ALL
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
