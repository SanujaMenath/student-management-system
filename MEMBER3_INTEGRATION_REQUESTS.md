# Member 3 – Integration Notes & Requests for Other Modules

Member 3 strictly implemented only the three assigned modules:
- **Admin – Fee Management** (`/admin/fees`, `src/actions/fees.ts`, `supabase/migrations/013_fee_structures.sql`)
- **Staff – Schedule** (`/staff/schedule`, `src/actions/schedule.ts`)
- **Parent – Events** (`/parent/events`, `src/actions/parent-events.ts`)

No other members' files were modified. Below are the small coordination items needed in other modules (or shared infrastructure) so everything works end-to-end:

---

## 1. Database Migration (Supabase Admin)
- **Apply `supabase/migrations/013_fee_structures.sql`** to the shared Supabase project.
  - Creates `public.fee_structures` with RLS (admin full access, staff read-only).
  - Adds `fee_structure_id` and `receipt_number` columns + unique indexes on `public.fee_invoices`.
  - Safe to re-run (`IF NOT EXISTS` / `DROP POLICY IF EXISTS`).

## 2. Admin – Events (Member 6)
- **File:** `src/app/admin/events/page.tsx` and `src/actions/events.ts` (currently mock UI / empty action file).
- **What is needed:**
  1. Connect Create / Edit / Delete Event to `public.events` (from `005_events_schema.sql`).
     - **Staff – Schedule** reads `public.events` where `status <> 'Draft'` and `event_date >= today`.
     - **Parent – Events** reads `public.events` where `status IN ('Scheduled', 'Parents notified')`.
  2. When **"Notify parents after saving"** is checked, insert a row into `public.notifications` (created in `012_staff_communication.sql`) for each parent (`profiles.role = 'parent'`) with:
     - `link: '/parent/events'`
     - `type: 'announcement'` (or `'info'`)
     - `title` / `message` describing the event
     - `is_read: false`
     - **Parent – Events** already queries `public.notifications` (matching `link` starting with `/parent/events` or mentioning `event`) and lets parents mark them as read.

## 3. Public Payment Portal & Stripe Webhook (Payment Portal Owner)
- **Files:** `src/actions/payments.ts`, `src/app/api/webhooks/stripe/route.ts`
- **Optional enhancement:** When marking an invoice `paid` online, optionally populate `receipt_number` (e.g., `RCP-YYYYMMDD-<6-char-id>`).
  - *Note:* Admin – Fee Management's receipt viewer already generates a deterministic fallback receipt number for online payments that don't have `receipt_number` set, so this is non-blocking.

## 4. Admin – Classes (Member 4)
- **Table:** `public.classes` (`schedule`, `room_number`, `age_group`, `teacher_id`).
- **Staff – Schedule** builds each teacher's Monday–Friday timetable from `public.classes` rows where `classes.teacher_id = staff.id` (linked via `staff.profile_id = auth.uid()`).
- Ensure staff records have `profile_id` linked and classes have `teacher_id` + `schedule` populated.

## 5. Pre-existing Build Blocker on `main` (Admin – Reports, Member 2 / 7)
- **File:** `src/app/admin/reports/page.tsx`
- On `origin/main` (from PR #53), `src/app/admin/reports/page.tsx` has unclosed JSX tags (`<div>` at line 398, `<label>` at lines 795 & 869), which prevents `next build` and full `tsc --noEmit` from completing across the repo.
- Because this file belongs to another module, Member 3 did not touch it. Fixing those closing tags will restore the full-repo `npm run build`.
