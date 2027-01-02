-- ============================================================================
-- 0009_rls_and_rpc_hardening.sql
-- Row Level Security for every public table + hardened helper functions/RPCs
-- ============================================================================
-- Policies are grouped by table and follow least privilege:
--   * admin  : full management where the app requires it
--   * staff  : assigned-class / own-record access only
--   * parent : own-children access only
--   * anon   : public reads/writes explicitly required by the public website
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Security helper functions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.get_my_role() = 'admin'::public.user_role;
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.gallery_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_admin();
$$;

REVOKE ALL ON FUNCTION public.gallery_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gallery_is_admin() TO anon, authenticated, service_role;

-- Prevent unprivileged users from changing profiles.role via direct UPDATE.
CREATE OR REPLACE FUNCTION public.prevent_non_admin_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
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

-- ----------------------------------------------------------------------------
-- 2. profiles
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles: admins manage all" ON public.profiles;
CREATE POLICY "Profiles: admins manage all"
  ON public.profiles FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Profiles: users view own" ON public.profiles;
CREATE POLICY "Profiles: users view own"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Profiles: users update own" ON public.profiles;
CREATE POLICY "Profiles: users update own"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Profiles: staff view assigned parents" ON public.profiles;
CREATE POLICY "Profiles: staff view assigned parents"
  ON public.profiles FOR SELECT TO authenticated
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

-- ----------------------------------------------------------------------------
-- 3. staff
-- ----------------------------------------------------------------------------
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff: admins manage all" ON public.staff;
CREATE POLICY "Staff: admins manage all"
  ON public.staff FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Staff: authenticated view directory" ON public.staff;
CREATE POLICY "Staff: authenticated view directory"
  ON public.staff FOR SELECT TO authenticated
  USING (true);

-- ----------------------------------------------------------------------------
-- 4. classes
-- ----------------------------------------------------------------------------
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Classes: admins manage all" ON public.classes;
CREATE POLICY "Classes: admins manage all"
  ON public.classes FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Classes: authenticated view all" ON public.classes;
CREATE POLICY "Classes: authenticated view all"
  ON public.classes FOR SELECT TO authenticated
  USING (true);

-- ----------------------------------------------------------------------------
-- 5. students
-- ----------------------------------------------------------------------------
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students: admins manage all" ON public.students;
CREATE POLICY "Students: admins manage all"
  ON public.students FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Students: staff view assigned classes" ON public.students;
CREATE POLICY "Students: staff view assigned classes"
  ON public.students FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.classes c
      JOIN public.staff st ON st.id = c.teacher_id
      WHERE c.id = students.class_id
        AND st.profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Students: parents view own children" ON public.students;
CREATE POLICY "Students: parents view own children"
  ON public.students FOR SELECT TO authenticated
  USING (parent_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 6. student_progress
-- ----------------------------------------------------------------------------
ALTER TABLE public.student_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Student progress: admins manage all" ON public.student_progress;
CREATE POLICY "Student progress: admins manage all"
  ON public.student_progress FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Student progress: staff view assigned" ON public.student_progress;
CREATE POLICY "Student progress: staff view assigned"
  ON public.student_progress FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.students s
      JOIN public.classes c ON c.id = s.class_id
      JOIN public.staff st ON st.id = c.teacher_id
      WHERE s.id = student_progress.student_id
        AND st.profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Student progress: staff insert assigned" ON public.student_progress;
CREATE POLICY "Student progress: staff insert assigned"
  ON public.student_progress FOR INSERT TO authenticated
  WITH CHECK (
    staff_id = auth.uid()
    AND public.get_my_role() = 'staff'::public.user_role
    AND EXISTS (
      SELECT 1
      FROM public.students s
      JOIN public.classes c ON c.id = s.class_id
      JOIN public.staff st ON st.id = c.teacher_id
      WHERE s.id = student_progress.student_id
        AND st.profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Student progress: parents view own children" ON public.student_progress;
CREATE POLICY "Student progress: parents view own children"
  ON public.student_progress FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.students s
      WHERE s.id = student_progress.student_id
        AND s.parent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 7. profile_update_requests (compatibility view: update_requests)
-- ----------------------------------------------------------------------------
ALTER TABLE public.profile_update_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Update requests: admins manage all" ON public.profile_update_requests;
CREATE POLICY "Update requests: admins manage all"
  ON public.profile_update_requests FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Update requests: parents view own" ON public.profile_update_requests;
CREATE POLICY "Update requests: parents view own"
  ON public.profile_update_requests FOR SELECT TO authenticated
  USING (parent_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 8. admissions
-- ----------------------------------------------------------------------------
ALTER TABLE public.admissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admissions: admins manage all" ON public.admissions;
CREATE POLICY "Admissions: admins manage all"
  ON public.admissions FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admissions: public submit pending" ON public.admissions;
CREATE POLICY "Admissions: public submit pending"
  ON public.admissions FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'Pending Review');

-- ----------------------------------------------------------------------------
-- 9. admission_forms
-- ----------------------------------------------------------------------------
ALTER TABLE public.admission_forms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admission forms: admins manage all" ON public.admission_forms;
CREATE POLICY "Admission forms: admins manage all"
  ON public.admission_forms FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admission forms: public read" ON public.admission_forms;
CREATE POLICY "Admission forms: public read"
  ON public.admission_forms FOR SELECT TO anon, authenticated
  USING (true);

-- ----------------------------------------------------------------------------
-- 10. career_applications
-- ----------------------------------------------------------------------------
ALTER TABLE public.career_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Career applications: admins manage all" ON public.career_applications;
CREATE POLICY "Career applications: admins manage all"
  ON public.career_applications FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 11. fee_structures
-- ----------------------------------------------------------------------------
ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Fee structures: admins manage all" ON public.fee_structures;
CREATE POLICY "Fee structures: admins manage all"
  ON public.fee_structures FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Fee structures: staff read" ON public.fee_structures;
CREATE POLICY "Fee structures: staff read"
  ON public.fee_structures FOR SELECT TO authenticated
  USING (public.get_my_role() = 'staff'::public.user_role);

-- ----------------------------------------------------------------------------
-- 12. fee_invoices (compatibility view: invoices)
-- ----------------------------------------------------------------------------
ALTER TABLE public.fee_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Fee invoices: admins manage all" ON public.fee_invoices;
CREATE POLICY "Fee invoices: admins manage all"
  ON public.fee_invoices FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Fee invoices: parents view own children" ON public.fee_invoices;
CREATE POLICY "Fee invoices: parents view own children"
  ON public.fee_invoices FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.students s
      WHERE s.id = fee_invoices.student_id
        AND s.parent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 13. payments
-- ----------------------------------------------------------------------------
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Payments: admins manage all" ON public.payments;
CREATE POLICY "Payments: admins manage all"
  ON public.payments FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Payments: parents view own children" ON public.payments;
CREATE POLICY "Payments: parents view own children"
  ON public.payments FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.fee_invoices fi
      JOIN public.students s ON s.id = fi.student_id
      WHERE fi.id = payments.invoice_id
        AND s.parent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 14. nursery_knowledge
-- ----------------------------------------------------------------------------
ALTER TABLE public.nursery_knowledge ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Nursery knowledge: admins manage all" ON public.nursery_knowledge;
CREATE POLICY "Nursery knowledge: admins manage all"
  ON public.nursery_knowledge FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Nursery knowledge: public read" ON public.nursery_knowledge;
CREATE POLICY "Nursery knowledge: public read"
  ON public.nursery_knowledge FOR SELECT TO anon, authenticated
  USING (true);

-- ----------------------------------------------------------------------------
-- 15. events
-- ----------------------------------------------------------------------------
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Events: admins manage all" ON public.events;
CREATE POLICY "Events: admins manage all"
  ON public.events FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Events: public read published" ON public.events;
CREATE POLICY "Events: public read published"
  ON public.events FOR SELECT TO anon, authenticated
  USING (status IN ('Scheduled', 'Parents notified'));

DROP POLICY IF EXISTS "Events: staff read all" ON public.events;
CREATE POLICY "Events: staff read all"
  ON public.events FOR SELECT TO authenticated
  USING (public.get_my_role() = 'staff'::public.user_role);

-- ----------------------------------------------------------------------------
-- 16. notifications (compatibility view: event_notifications)
-- ----------------------------------------------------------------------------
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Notifications: admins manage all" ON public.notifications;
CREATE POLICY "Notifications: admins manage all"
  ON public.notifications FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Notifications: users view own" ON public.notifications;
CREATE POLICY "Notifications: users view own"
  ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Notifications: users update own" ON public.notifications;
CREATE POLICY "Notifications: users update own"
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Notifications: staff insert own" ON public.notifications;
CREATE POLICY "Notifications: staff insert own"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.get_my_role() = 'staff'::public.user_role
  );

-- ----------------------------------------------------------------------------
-- 17. announcements
-- ----------------------------------------------------------------------------
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Announcements: admins manage all" ON public.announcements;
CREATE POLICY "Announcements: admins manage all"
  ON public.announcements FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Announcements: authenticated read" ON public.announcements;
CREATE POLICY "Announcements: authenticated read"
  ON public.announcements FOR SELECT TO authenticated
  USING (true);

-- ----------------------------------------------------------------------------
-- 18. incident_reports
-- ----------------------------------------------------------------------------
ALTER TABLE public.incident_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Incident reports: admins manage all" ON public.incident_reports;
CREATE POLICY "Incident reports: admins manage all"
  ON public.incident_reports FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Incident reports: staff view own" ON public.incident_reports;
CREATE POLICY "Incident reports: staff view own"
  ON public.incident_reports FOR SELECT TO authenticated
  USING (reporter_profile_id = auth.uid());

DROP POLICY IF EXISTS "Incident reports: staff insert assigned" ON public.incident_reports;
CREATE POLICY "Incident reports: staff insert assigned"
  ON public.incident_reports FOR INSERT TO authenticated
  WITH CHECK (
    reporter_profile_id = auth.uid()
    AND public.get_my_role() = 'staff'::public.user_role
    AND EXISTS (
      SELECT 1
      FROM public.classes c
      JOIN public.staff s ON c.teacher_id = s.id
      WHERE s.profile_id = auth.uid()
        AND s.id = incident_reports.staff_id
        AND s.status = 'Active'
        AND c.id = incident_reports.class_id
    )
    AND EXISTS (
      SELECT 1
      FROM public.students st
      WHERE st.id = incident_reports.student_id
        AND st.class_id = incident_reports.class_id
        AND st.status = 'Active'
    )
  );

-- ----------------------------------------------------------------------------
-- 19. learning_materials
-- ----------------------------------------------------------------------------
ALTER TABLE public.learning_materials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Learning materials: admins manage all" ON public.learning_materials;
CREATE POLICY "Learning materials: admins manage all"
  ON public.learning_materials FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Learning materials: staff view assigned" ON public.learning_materials;
CREATE POLICY "Learning materials: staff view assigned"
  ON public.learning_materials FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.classes c
      JOIN public.staff st ON st.id = c.teacher_id
      WHERE c.id = learning_materials.class_id
        AND st.profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Learning materials: parents view enrolled" ON public.learning_materials;
CREATE POLICY "Learning materials: parents view enrolled"
  ON public.learning_materials FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.students s
      WHERE s.parent_id = auth.uid()
        AND s.class_id = learning_materials.class_id
    )
  );

DROP POLICY IF EXISTS "Learning materials: staff insert assigned" ON public.learning_materials;
CREATE POLICY "Learning materials: staff insert assigned"
  ON public.learning_materials FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND public.get_my_role() = 'staff'::public.user_role
    AND EXISTS (
      SELECT 1
      FROM public.classes c
      JOIN public.staff st ON st.id = c.teacher_id
      WHERE c.id = learning_materials.class_id
        AND st.profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Learning materials: staff delete own" ON public.learning_materials;
CREATE POLICY "Learning materials: staff delete own"
  ON public.learning_materials FOR DELETE TO authenticated
  USING (
    uploaded_by = auth.uid()
    AND public.get_my_role() = 'staff'::public.user_role
    AND EXISTS (
      SELECT 1
      FROM public.classes c
      JOIN public.staff st ON st.id = c.teacher_id
      WHERE c.id = learning_materials.class_id
        AND st.profile_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 20. gallery_albums
-- ----------------------------------------------------------------------------
ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Gallery albums: admins manage all" ON public.gallery_albums;
CREATE POLICY "Gallery albums: admins manage all"
  ON public.gallery_albums FOR ALL TO authenticated
  USING (public.gallery_is_admin())
  WITH CHECK (public.gallery_is_admin());

DROP POLICY IF EXISTS "Gallery albums: public read published" ON public.gallery_albums;
CREATE POLICY "Gallery albums: public read published"
  ON public.gallery_albums FOR SELECT TO anon, authenticated
  USING (is_published = true);

-- ----------------------------------------------------------------------------
-- 21. gallery_images
-- ----------------------------------------------------------------------------
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Gallery images: admins manage all" ON public.gallery_images;
CREATE POLICY "Gallery images: admins manage all"
  ON public.gallery_images FOR ALL TO authenticated
  USING (public.gallery_is_admin())
  WITH CHECK (public.gallery_is_admin());

DROP POLICY IF EXISTS "Gallery images: public read published" ON public.gallery_images;
CREATE POLICY "Gallery images: public read published"
  ON public.gallery_images FOR SELECT TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1
      FROM public.gallery_albums ga
      WHERE ga.id = gallery_images.album_id
        AND ga.is_published = true
    )
  );

-- ----------------------------------------------------------------------------
-- 22. report_history
-- ----------------------------------------------------------------------------
ALTER TABLE public.report_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Report history: admins read" ON public.report_history;
CREATE POLICY "Report history: admins read"
  ON public.report_history FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Report history: admins insert" ON public.report_history;
CREATE POLICY "Report history: admins insert"
  ON public.report_history FOR INSERT TO authenticated
  WITH CHECK (generated_by = auth.uid() AND public.is_admin());

DROP POLICY IF EXISTS "Report history: admins delete" ON public.report_history;
CREATE POLICY "Report history: admins delete"
  ON public.report_history FOR DELETE TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 23. RPCs with hardened search_path
-- ----------------------------------------------------------------------------

-- Public RAG matching RPC used by /api/chat (via service role, also safe for
-- public read since nursery_knowledge is public reference content).
CREATE OR REPLACE FUNCTION public.match_nursery_knowledge(
  query_embedding vector(768),
  match_threshold double precision,
  match_count integer
)
RETURNS TABLE (
  id bigint,
  content text,
  similarity double precision
)
LANGUAGE sql
STABLE
SET search_path = public, extensions, pg_temp
AS $$
  SELECT
    nk.id,
    nk.content,
    (1 - (nk.embedding <=> query_embedding))::double precision AS similarity
  FROM public.nursery_knowledge nk
  WHERE nk.embedding IS NOT NULL
    AND (1 - (nk.embedding <=> query_embedding)) > match_threshold
  ORDER BY similarity DESC
  LIMIT match_count;
$$;

REVOKE ALL ON FUNCTION public.match_nursery_knowledge(vector, double precision, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.match_nursery_knowledge(vector, double precision, integer)
  TO anon, authenticated, service_role;

-- Public admission-number invoice lookup (returns minimal invoice/student data
-- without exposing full tables to anon).
CREATE OR REPLACE FUNCTION public.get_student_invoice_lookup(p_admission_number TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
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
GRANT EXECUTE ON FUNCTION public.get_student_invoice_lookup(TEXT) TO anon, authenticated, service_role;

-- Parent child photo update (students rows are not directly writable by parents)
CREATE OR REPLACE FUNCTION public.set_child_photo(p_student_id uuid, p_path text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.students s
    WHERE s.id = p_student_id
      AND s.parent_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  IF p_path IS NOT NULL AND p_path NOT LIKE p_student_id::text || '/%' THEN
    RAISE EXCEPTION 'Invalid photo path';
  END IF;

  UPDATE public.students
  SET photo_path = p_path, updated_at = now()
  WHERE id = p_student_id;
END;
$$;

REVOKE ALL ON FUNCTION public.set_child_photo(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_child_photo(uuid, text) TO authenticated, service_role;

-- Parent "Request update" saved to profile_update_requests (update_requests view)
-- and sent to every admin as an in-app notification. Returns the number of
-- admins notified.
CREATE OR REPLACE FUNCTION public.request_child_update(p_student_id uuid, p_message text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_msg text := trim(coalesce(p_message, ''));
  v_first text;
  v_last text;
  v_adm text;
  v_parent text;
  v_count integer;
BEGIN
  IF char_length(v_msg) < 5 OR char_length(v_msg) > 500 THEN
    RAISE EXCEPTION 'Message must be 5 to 500 characters';
  END IF;

  SELECT s.first_name, s.last_name, s.admission_number
    INTO v_first, v_last, v_adm
  FROM public.students s
  WHERE s.id = p_student_id
    AND s.parent_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  SELECT CASE
           WHEN p.full_name IS NULL OR p.full_name = 'New User' THEN p.email
           ELSE p.full_name
         END
    INTO v_parent
  FROM public.profiles p
  WHERE p.id = auth.uid();

  INSERT INTO public.profile_update_requests (student_id, parent_id, message)
  VALUES (p_student_id, auth.uid(), v_msg);

  INSERT INTO public.notifications (user_id, title, message, type)
  SELECT a.id,
         'Profile update request: ' || v_first || ' ' || v_last,
         coalesce(v_parent, 'A parent') || ' (' || v_adm || '): ' || v_msg,
         'info'
  FROM public.profiles a
  WHERE a.role = 'admin';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.request_child_update(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_child_update(uuid, text) TO authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 24. Explicit table/sequence/view grants (RLS remains the enforcement layer)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Service role is used by server-side API routes/webhooks; it also bypasses RLS.
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.invoices, public.event_notifications, public.update_requests
  TO authenticated;

-- Public (anon) access is limited to the public website surfaces.
GRANT SELECT
  ON public.admission_forms,
     public.gallery_albums,
     public.gallery_images,
     public.nursery_knowledge,
     public.events
  TO anon;
GRANT INSERT ON public.admissions TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.admissions_id_seq TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
