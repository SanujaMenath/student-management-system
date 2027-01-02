-- ============================================================================
-- 0006_communications_and_knowledge.sql
-- Nursery knowledge base, events, notifications, announcements, incident reports
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Nursery knowledge base (RAG chunks for the public chat assistant)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.nursery_knowledge (
  id BIGSERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  embedding vector(768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_nursery_knowledge_category
  ON public.nursery_knowledge(category);

DROP TRIGGER IF EXISTS trg_nursery_knowledge_updated_at ON public.nursery_knowledge;
CREATE TRIGGER trg_nursery_knowledge_updated_at
  BEFORE UPDATE ON public.nursery_knowledge
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Institute events (TEXT PK such as EVT-032)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  event_date DATE NOT NULL,
  event_time TEXT NOT NULL DEFAULT '9:00 AM',
  location TEXT NOT NULL,
  status public.event_status NOT NULL DEFAULT 'Draft',
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_event_date
  ON public.events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_status_date
  ON public.events(status, event_date);

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Notifications (per-user inbox used by parent events, staff communication,
-- incident confirmation and profile update requests). The compatibility view
-- `event_notifications` exposes this table under the consolidated schema name.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info'
    CHECK (type IN ('info', 'warning', 'success', 'alert', 'announcement', 'incident')),
  is_read BOOLEAN NOT NULL DEFAULT false,
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id
  ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at
  ON public.notifications(created_at DESC);

CREATE OR REPLACE VIEW public.event_notifications
WITH (security_invoker = true)
AS
SELECT id, user_id, title, message, type, is_read, link, created_at
FROM public.notifications;

-- ----------------------------------------------------------------------------
-- Announcements (TEXT PK such as ANN-001)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  content TEXT NOT NULL,
  target_class TEXT DEFAULT 'All Classes',
  published_by TEXT DEFAULT 'Administration',
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_important BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_published_at
  ON public.announcements(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_target_class
  ON public.announcements(target_class);
CREATE INDEX IF NOT EXISTS idx_announcements_category
  ON public.announcements(category);
CREATE INDEX IF NOT EXISTS idx_announcements_important
  ON public.announcements(is_important, published_at DESC);

DROP TRIGGER IF EXISTS trg_announcements_updated_at ON public.announcements;
CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Incident reports submitted by staff for assigned active students
-- Attachment files live outside the five consolidated buckets; see
-- SCHEMA_CHANGES.md for the `incident-attachments` mismatch note.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.incident_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE RESTRICT,
  class_id BIGINT NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  reporter_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  staff_id TEXT NOT NULL REFERENCES public.staff(id) ON DELETE RESTRICT,
  incident_date DATE NOT NULL,
  incident_type TEXT NOT NULL CHECK (
    incident_type IN ('Injury', 'Illness', 'Behavioral', 'Safety Concern', 'Other')
  ),
  description TEXT NOT NULL,
  action_taken TEXT,
  status TEXT NOT NULL DEFAULT 'Submitted'
    CHECK (status IN ('Submitted', 'Under Review', 'Resolved')),
  admin_notes TEXT,
  attachment_path TEXT,
  attachment_name TEXT,
  attachment_size INTEGER CHECK (attachment_size IS NULL OR attachment_size > 0),
  attachment_mime_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_incident_reports_student_id
  ON public.incident_reports(student_id);
CREATE INDEX IF NOT EXISTS idx_incident_reports_class_id
  ON public.incident_reports(class_id);
CREATE INDEX IF NOT EXISTS idx_incident_reports_reporter_profile_id
  ON public.incident_reports(reporter_profile_id);
CREATE INDEX IF NOT EXISTS idx_incident_reports_staff_id
  ON public.incident_reports(staff_id);
CREATE INDEX IF NOT EXISTS idx_incident_reports_incident_date
  ON public.incident_reports(incident_date DESC);
CREATE INDEX IF NOT EXISTS idx_incident_reports_status
  ON public.incident_reports(status);
CREATE INDEX IF NOT EXISTS idx_incident_reports_created_at
  ON public.incident_reports(created_at DESC);

DROP TRIGGER IF EXISTS trg_incident_reports_updated_at ON public.incident_reports;
CREATE TRIGGER trg_incident_reports_updated_at
  BEFORE UPDATE ON public.incident_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();
