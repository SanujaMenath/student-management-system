-- Admission form (PDF) that admins upload and visitors download.
-- Run once in the Supabase SQL Editor (project owner).

-- 1) Storage bucket: public so visitors can download, PDF only, max 5 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('admission-forms', 'admission-forms', true, 5242880, array['application/pdf'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['application/pdf'];

-- 2) Table that remembers which file is the current form
create table if not exists public.admission_forms (
  id bigint generated always as identity primary key,
  file_name text not null,
  file_path text not null unique,
  file_size integer,
  created_at timestamptz not null default now()
);

alter table public.admission_forms enable row level security;

-- Anyone (including visitors) can see which form is current
drop policy if exists "Anyone can read admission forms" on public.admission_forms;
create policy "Anyone can read admission forms"
  on public.admission_forms for select
  to anon, authenticated
  using (true);

-- Only admins can add or remove forms
drop policy if exists "Admins can add admission forms" on public.admission_forms;
create policy "Admins can add admission forms"
  on public.admission_forms for insert
  to authenticated
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "Admins can delete admission forms" on public.admission_forms;
create policy "Admins can delete admission forms"
  on public.admission_forms for delete
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 3) Storage rules for the bucket
drop policy if exists "Admission forms are listable" on storage.objects;
create policy "Admission forms are listable"
  on storage.objects for select
  using (bucket_id = 'admission-forms');

drop policy if exists "Admins can upload admission forms" on storage.objects;
create policy "Admins can upload admission forms"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'admission-forms'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "Admins can delete admission form files" on storage.objects;
create policy "Admins can delete admission form files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'admission-forms'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

notify pgrst, 'reload schema';