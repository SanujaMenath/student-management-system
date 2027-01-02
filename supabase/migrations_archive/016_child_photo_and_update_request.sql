-- Child profile: child photo + "Request update" button.
-- Run once in the Supabase SQL Editor (project owner).
-- Save in the repo as: supabase/migrations/016_child_photo_and_update_request.sql

-- 1) Column that remembers where the child's photo is stored
alter table public.students
  add column if not exists photo_path text;

-- 2) Private bucket for child photos (JPG / PNG / WebP, max 2 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-photos', 'student-photos', false, 2097152,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Photos are stored as  <student_id>/<timestamp>.<ext>
-- A parent may only touch the folder of their own child.

drop policy if exists "Parents upload own child photo" on storage.objects;
create policy "Parents upload own child photo"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'student-photos'
    and exists (
      select 1 from public.students s
      where s.id::text = (storage.foldername(name))[1]
        and s.parent_id = auth.uid()
    )
  );

drop policy if exists "Parents and admins read child photos" on storage.objects;
create policy "Parents and admins read child photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'student-photos'
    and (
      exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role = 'admin'
      )
      or exists (
        select 1 from public.students s
        where s.id::text = (storage.foldername(name))[1]
          and s.parent_id = auth.uid()
      )
    )
  );

drop policy if exists "Parents delete own child photo" on storage.objects;
create policy "Parents delete own child photo"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'student-photos'
    and (
      exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role = 'admin'
      )
      or exists (
        select 1 from public.students s
        where s.id::text = (storage.foldername(name))[1]
          and s.parent_id = auth.uid()
      )
    )
  );

-- 3) Parents cannot update the students table directly, so they save the
--    photo through this function. It only works for their own child.
create or replace function public.set_child_photo(p_student_id uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from public.students
    where id = p_student_id and parent_id = auth.uid()
  ) then
    raise exception 'Not allowed';
  end if;

  if p_path is not null and p_path not like p_student_id::text || '/%' then
    raise exception 'Invalid photo path';
  end if;

  update public.students
  set photo_path = p_path, updated_at = now()
  where id = p_student_id;
end;
$$;

revoke all on function public.set_child_photo(uuid, text) from public;
grant execute on function public.set_child_photo(uuid, text) to authenticated;

-- 4) "Request update": sends a notification to every admin.
--    Returns how many admins were notified.
create or replace function public.request_child_update(p_student_id uuid, p_message text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_msg text := trim(coalesce(p_message, ''));
  v_first text;
  v_last text;
  v_adm text;
  v_parent text;
  v_count integer;
begin
  if length(v_msg) < 5 or length(v_msg) > 500 then
    raise exception 'Message must be 5 to 500 characters';
  end if;

  select s.first_name, s.last_name, s.admission_number
    into v_first, v_last, v_adm
  from public.students s
  where s.id = p_student_id and s.parent_id = auth.uid();

  if not found then
    raise exception 'Not allowed';
  end if;

  select case when p.full_name is null or p.full_name = 'New User'
              then p.email else p.full_name end
    into v_parent
  from public.profiles p
  where p.id = auth.uid();

  insert into public.notifications (user_id, title, message, type)
  select a.id,
         'Profile update request: ' || v_first || ' ' || v_last,
         coalesce(v_parent, 'A parent') || ' (' || v_adm || '): ' || v_msg,
         'info'
  from public.profiles a
  where a.role = 'admin';

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.request_child_update(uuid, text) from public;
grant execute on function public.request_child_update(uuid, text) to authenticated;

notify pgrst, 'reload schema';