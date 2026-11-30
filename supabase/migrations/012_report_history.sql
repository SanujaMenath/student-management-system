-- Report history stores metadata only. Exported PDF/CSV files are generated on demand.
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
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT report_history_valid_date_range
    CHECK (
      (from_date IS NULL AND to_date IS NULL)
      OR (from_date IS NOT NULL AND to_date IS NOT NULL AND from_date <= to_date)
    )
);

CREATE INDEX IF NOT EXISTS idx_report_history_generated_at
  ON public.report_history (generated_at DESC);

CREATE INDEX IF NOT EXISTS idx_report_history_generated_by
  ON public.report_history (generated_by);

CREATE INDEX IF NOT EXISTS idx_report_history_report_type
  ON public.report_history (report_type);

ALTER TABLE public.report_history ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'report_history'
      AND policyname = 'Admins can view report history'
  ) THEN
    CREATE POLICY "Admins can view report history"
      ON public.report_history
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
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'report_history'
      AND policyname = 'Admins can create report history'
  ) THEN
    CREATE POLICY "Admins can create report history"
      ON public.report_history
      FOR INSERT
      TO authenticated
      WITH CHECK (
        generated_by = auth.uid()
        AND EXISTS (
          SELECT 1
          FROM public.profiles
          WHERE profiles.id = auth.uid()
            AND profiles.role = 'admin'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'report_history'
      AND policyname = 'Admins can delete report history'
  ) THEN
    CREATE POLICY "Admins can delete report history"
      ON public.report_history
      FOR DELETE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.profiles
          WHERE profiles.id = auth.uid()
            AND profiles.role = 'admin'
        )
      );
  END IF;
END
$$;
