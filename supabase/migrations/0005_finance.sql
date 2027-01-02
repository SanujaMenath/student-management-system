-- ============================================================================
-- 0005_finance.sql
-- Fee structures, invoices (fee_invoices) and payment ledger with Stripe fields
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Fee structures (admin-defined templates used to generate invoices)
-- ----------------------------------------------------------------------------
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fee_structures_class_id
  ON public.fee_structures(class_id);
CREATE INDEX IF NOT EXISTS idx_fee_structures_active
  ON public.fee_structures(is_active, due_date);
CREATE INDEX IF NOT EXISTS idx_fee_structures_term
  ON public.fee_structures(term, billing_month);

DROP TRIGGER IF EXISTS trg_fee_structures_updated_at ON public.fee_structures;
CREATE TRIGGER trg_fee_structures_updated_at
  BEFORE UPDATE ON public.fee_structures
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Invoices. The live application calls this table `fee_invoices`; the
-- compatibility view `invoices` (below) exposes the same rows under the
-- consolidated schema name.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fee_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  fee_structure_id BIGINT REFERENCES public.fee_structures(id) ON DELETE SET NULL,
  term TEXT NOT NULL,
  billing_month TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  amount_paid NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  due_date DATE NOT NULL,
  status public.payment_status NOT NULL DEFAULT 'pending',
  payment_method public.payment_method,
  reference_no TEXT,
  receipt_number TEXT,
  paid_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fee_invoices_student_id
  ON public.fee_invoices(student_id);
CREATE INDEX IF NOT EXISTS idx_fee_invoices_fee_structure_id
  ON public.fee_invoices(fee_structure_id);
CREATE INDEX IF NOT EXISTS idx_fee_invoices_status_due
  ON public.fee_invoices(status, due_date);
CREATE INDEX IF NOT EXISTS idx_fee_invoices_created_at
  ON public.fee_invoices(created_at);
CREATE INDEX IF NOT EXISTS idx_fee_invoices_paid_at
  ON public.fee_invoices(paid_at)
  WHERE paid_at IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_fee_invoices_receipt_number
  ON public.fee_invoices(receipt_number)
  WHERE receipt_number IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_fee_invoices_structure_student
  ON public.fee_invoices(fee_structure_id, student_id)
  WHERE fee_structure_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_fee_invoices_updated_at ON public.fee_invoices;
CREATE TRIGGER trg_fee_invoices_updated_at
  BEFORE UPDATE ON public.fee_invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE VIEW public.invoices
WITH (security_invoker = true)
AS SELECT * FROM public.fee_invoices;

-- ----------------------------------------------------------------------------
-- Payment attempts / settlement ledger. Includes the Stripe Checkout session
-- and PaymentIntent identifiers used by the payment flow.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.fee_invoices(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'LKR',
  status public.payment_status NOT NULL DEFAULT 'pending',
  payment_method public.payment_method,
  stripe_session_id TEXT,
  stripe_payment_intent_id TEXT,
  reference_no TEXT,
  receipt_number TEXT,
  paid_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON public.payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_student_id ON public.payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_status_created
  ON public.payments(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_paid_at
  ON public.payments(paid_at)
  WHERE paid_at IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_stripe_session_id
  ON public.payments(stripe_session_id)
  WHERE stripe_session_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_stripe_payment_intent_id
  ON public.payments(stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_receipt_number
  ON public.payments(receipt_number)
  WHERE receipt_number IS NOT NULL;

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();
