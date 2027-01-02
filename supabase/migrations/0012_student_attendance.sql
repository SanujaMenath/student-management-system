BEGIN;

CREATE TABLE public.student_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL
    REFERENCES public.students(id) ON DELETE CASCADE,
  attendance_date DATE NOT NULL,
  status TEXT NOT NULL
    CHECK (status IN ('present', 'absent', 'late')),
  recorded_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT unique_student_attendance
    UNIQUE (student_id, attendance_date)
);

CREATE INDEX idx_student_attendance_date
  ON public.student_attendance(attendance_date);

CREATE FUNCTION public.update_student_attendance_revision()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.revision := OLD.revision + 1;
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_student_attendance_updated
  BEFORE UPDATE ON public.student_attendance
  FOR EACH ROW
  EXECUTE FUNCTION public.update_student_attendance_revision();

CREATE FUNCTION public.can_manage_student_attendance(
  p_student_id UUID
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    public.get_my_role() = 'staff'::public.user_role
    AND EXISTS (
      SELECT 1
      FROM public.students s
      JOIN public.classes c ON c.id = s.class_id
      JOIN public.staff st ON st.id = c.teacher_id
      WHERE s.id = p_student_id
        AND st.profile_id = auth.uid()
        AND st.status = 'Active'
    );
$$;

REVOKE ALL ON FUNCTION
  public.can_manage_student_attendance(UUID)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  public.can_manage_student_attendance(UUID)
TO authenticated;

ALTER TABLE public.student_attendance
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.student_attendance
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.student_attendance
TO authenticated;

GRANT INSERT (
  student_id, attendance_date, status, recorded_by
) ON public.student_attendance TO authenticated;

GRANT UPDATE (
  status, recorded_by
) ON public.student_attendance TO authenticated;

CREATE POLICY "Attendance: staff view assigned students"
ON public.student_attendance
FOR SELECT TO authenticated
USING (
  public.can_manage_student_attendance(student_id)
);

CREATE POLICY "Attendance: staff insert assigned students"
ON public.student_attendance
FOR INSERT TO authenticated
WITH CHECK (
  recorded_by = auth.uid()
  AND public.can_manage_student_attendance(student_id)
  AND attendance_date <=
    (now() AT TIME ZONE 'Asia/Colombo')::date
);

CREATE POLICY "Attendance: staff update assigned students"
ON public.student_attendance
FOR UPDATE TO authenticated
USING (
  public.can_manage_student_attendance(student_id)
)
WITH CHECK (
  recorded_by = auth.uid()
  AND public.can_manage_student_attendance(student_id)
);

CREATE POLICY "Attendance: parents view own children"
ON public.student_attendance
FOR SELECT TO authenticated
USING (
  public.get_my_role() = 'parent'::public.user_role
  AND EXISTS (
    SELECT 1
    FROM public.students s
    WHERE s.id = student_attendance.student_id
      AND s.parent_id = auth.uid()
  )
);
CREATE FUNCTION public.get_staff_student_attendance_rates()
RETURNS TABLE (
  student_id UUID,
  attendance_rate INTEGER
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    sa.student_id,
    ROUND(
      100.0 * COUNT(*) FILTER (
        WHERE sa.status IN ('present', 'late')
      ) / COUNT(*)
    )::INTEGER AS attendance_rate
  FROM public.student_attendance sa
  WHERE public.get_my_role() = 'staff'::public.user_role
  GROUP BY sa.student_id;
$$;

REVOKE ALL ON FUNCTION
  public.get_staff_student_attendance_rates()
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  public.get_staff_student_attendance_rates()
TO authenticated;

COMMIT;