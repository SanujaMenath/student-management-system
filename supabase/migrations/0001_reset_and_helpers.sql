-- ============================================================================
-- 0001_reset_and_helpers.sql
-- Handahamy Educational Institute — consolidated schema reset + shared helpers
-- ============================================================================
-- WARNING: This migration intentionally drops application tables in public so
-- the consolidated schema can be rebuilt cleanly. It never drops auth.users or
-- any auth/system table. Auth trigger attachment is recreated in 0002.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- ----------------------------------------------------------------------------
-- 1. Drop compatibility views first (depend on tables)
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS public.invoices;
DROP VIEW IF EXISTS public.event_notifications;
DROP VIEW IF EXISTS public.update_requests;

-- ----------------------------------------------------------------------------
-- 2. Drop application tables in reverse dependency order
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS public.report_history CASCADE;
DROP TABLE IF EXISTS public.gallery_images CASCADE;
DROP TABLE IF EXISTS public.gallery_albums CASCADE;
DROP TABLE IF EXISTS public.learning_materials CASCADE;
DROP TABLE IF EXISTS public.incident_reports CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.announcements CASCADE;
DROP TABLE IF EXISTS public.events CASCADE;
DROP TABLE IF EXISTS public.nursery_knowledge CASCADE;
DROP TABLE IF EXISTS public.payments CASCADE;
DROP TABLE IF EXISTS public.fee_invoices CASCADE;
DROP TABLE IF EXISTS public.fee_structures CASCADE;
DROP TABLE IF EXISTS public.fee_payments CASCADE;
DROP TABLE IF EXISTS public.profile_update_requests CASCADE;
DROP TABLE IF EXISTS public.student_progress CASCADE;
DROP TABLE IF EXISTS public.students CASCADE;
DROP TABLE IF EXISTS public.classes CASCADE;
DROP TABLE IF EXISTS public.admission_forms CASCADE;
DROP TABLE IF EXISTS public.career_applications CASCADE;
DROP TABLE IF EXISTS public.admissions CASCADE;
DROP TABLE IF EXISTS public.staff CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Legacy helper functions that are no longer part of the consolidated schema
-- (incident-attachment storage is intentionally omitted; see SCHEMA_CHANGES.md).
DROP FUNCTION IF EXISTS public.get_uploader_from_incident_path(text) CASCADE;
DROP FUNCTION IF EXISTS public.is_incident_attachment_referenced(text) CASCADE;
DROP FUNCTION IF EXISTS public.set_staff_updated_at() CASCADE;

-- ----------------------------------------------------------------------------
-- 3. Drop old custom enum types (safe on first run; recreates cleanly)
-- ----------------------------------------------------------------------------
DROP TYPE IF EXISTS public.payment_method CASCADE;
DROP TYPE IF EXISTS public.payment_status CASCADE;
DROP TYPE IF EXISTS public.event_status CASCADE;
DROP TYPE IF EXISTS public.staff_status CASCADE;
DROP TYPE IF EXISTS public.user_role CASCADE;

-- ----------------------------------------------------------------------------
-- 4. Shared enum types
-- ----------------------------------------------------------------------------
CREATE TYPE public.user_role AS ENUM ('admin', 'staff', 'parent');

CREATE TYPE public.staff_status AS ENUM ('Active', 'On leave', 'Inactive');

CREATE TYPE public.event_status AS ENUM (
  'Parents notified',
  'Scheduled',
  'Draft',
  'Planning'
);

CREATE TYPE public.payment_status AS ENUM ('pending', 'paid', 'failed', 'refunded');

CREATE TYPE public.payment_method AS ENUM (
  'card',
  'bank_transfer',
  'cash',
  'online_gateway'
);

-- ----------------------------------------------------------------------------
-- 5. Generic updated_at trigger helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- NOTE: public.get_my_role() lives in 0002_profiles_and_auth.sql because it
-- queries public.profiles, which is created in that migration.
