-- Migration: 013_security_rls_and_rpc_hardening.sql
-- Purpose:
--   1. Prevent privilege escalation via auth.users signup metadata and self-update
--      of profiles.role.
--   2. Scope public.profiles SELECT policy to own profile, admins, and assigned staff.
--   3. Remove unauthenticated anon SELECT access on public.fee_invoices and restrict
--      admissions/fee management policies to admins.
--   4. Provide scoped SECURITY DEFINER RPC `get_student_invoice_lookup` for public
--      admission-number invoice lookup without exposing full invoice/student tables.

-- 1. Harden handle_new_user() so public signups cannot self-assign elevated roles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', 'New User'),
    new.email,
    'parent'::public.user_role
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
EXCEPTION
  WHEN others THEN
    RAISE LOG 'Error in handle_new_user: %', SQLERRM;
    RETURN new;
END;
$$;

-- 2. Prevent non-admin users from modifying profiles.role via client UPDATE
CREATE OR REPLACE FUNCTION public.prevent_non_admin_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Allow service_role / postgres migrations (auth.uid() IS NULL) or active admins
    IF auth.uid() IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    ) THEN
      RAISE EXCEPTION 'Unauthorized: role cannot be modified by non-administrators';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_non_admin_role_change ON public.profiles;
CREATE TRIGGER trg_prevent_non_admin_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_non_admin_role_change();

-- 3. Scope public.profiles SELECT RLS
DROP POLICY IF EXISTS "Public profiles are viewable by authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Staff can view assigned student parent profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE POLICY "Staff can view assigned student parent profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.students s
      JOIN public.classes c ON c.id = s.class_id
      JOIN public.staff st ON st.id = c.teacher_id
      WHERE s.parent_id = profiles.id
        AND st.profile_id = auth.uid()
    )
  );

-- Harden profiles UPDATE policy with explicit WITH CHECK
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 4. Restrict admissions, fee_payments, and fee_invoices policies
DROP POLICY IF EXISTS "Admin full access to admissions" ON public.admissions;
CREATE POLICY "Admin full access to admissions"
  ON public.admissions FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Admin full access to fee_payments" ON public.fee_payments;
CREATE POLICY "Admin full access to fee_payments"
  ON public.fee_payments FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Public can read invoice for direct payment" ON public.fee_invoices;
DROP POLICY IF EXISTS "Admins and Staff full access to fee_invoices" ON public.fee_invoices;
CREATE POLICY "Admins full access to fee_invoices"
  ON public.fee_invoices FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 5. Scoped SECURITY DEFINER RPC for public admission-number invoice lookup
CREATE OR REPLACE FUNCTION public.get_student_invoice_lookup(p_admission_number TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_index TEXT;
  v_student RECORD;
  v_invoice RECORD;
BEGIN
  v_clean_index := UPPER(TRIM(COALESCE(p_admission_number, '')));
  IF v_clean_index = '' THEN
    RETURN NULL;
  END IF;

  SELECT
    s.id,
    s.admission_number,
    s.first_name,
    s.last_name,
    c.name AS class_name
  INTO v_student
  FROM public.students s
  LEFT JOIN public.classes c ON c.id = s.class_id
  WHERE UPPER(s.admission_number) = v_clean_index
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT
    fi.id,
    fi.invoice_number,
    fi.term,
    fi.billing_month,
    fi.amount,
    fi.due_date,
    fi.status
  INTO v_invoice
  FROM public.fee_invoices fi
  WHERE fi.student_id = v_student.id
    AND fi.status = 'pending'
  ORDER BY fi.due_date ASC, fi.created_at ASC
  LIMIT 1;

  RETURN jsonb_build_object(
    'student', jsonb_build_object(
      'id', v_student.id,
      'admission_number', v_student.admission_number,
      'first_name', v_student.first_name,
      'last_name', v_student.last_name,
      'classes', CASE
        WHEN v_student.class_name IS NOT NULL THEN jsonb_build_object('name', v_student.class_name)
        ELSE NULL
      END
    ),
    'invoice', CASE
      WHEN v_invoice.id IS NOT NULL THEN jsonb_build_object(
        'id', v_invoice.id,
        'invoice_number', v_invoice.invoice_number,
        'term', v_invoice.term,
        'billing_month', v_invoice.billing_month,
        'amount', v_invoice.amount,
        'due_date', v_invoice.due_date,
        'status', v_invoice.status
      )
      ELSE NULL
    END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_student_invoice_lookup(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_student_invoice_lookup(TEXT) TO anon, authenticated;
