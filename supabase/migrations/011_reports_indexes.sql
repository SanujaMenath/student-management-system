CREATE INDEX IF NOT EXISTS idx_fee_invoices_created_at
  ON public.fee_invoices (created_at);

CREATE INDEX IF NOT EXISTS idx_fee_invoices_paid_at
  ON public.fee_invoices (paid_at)
  WHERE paid_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_fee_invoices_student_id
  ON public.fee_invoices (student_id);

CREATE INDEX IF NOT EXISTS idx_students_class_id
  ON public.students (class_id)
  WHERE class_id IS NOT NULL;
