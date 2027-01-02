-- "Request update" from the parent child-profile page now saves to its own
-- table (the notifications table from migration 012 is not in the live DB).
-- Run once in the Supabase SQL Editor (project owner).
-- Save in the repo as: supabase/migrations/017_update_requests.sql

create table if not exists public.profile_update_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  parent_id uuid not null references public.profiles(id) on delete cascade,
  message text not null check (char_length(message) between 5 and 500),
  status text not null default 'Open' check (status in ('Open', 'Done')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_profile_update_requests_status
  on public.profile_update_requests (status, created_at desc);

create index if not exists idx_profile_update_requests_parent
  on public.profile_update_requests (parent_id);

alter table public.profile_update_requests enable row level security;

-- Parents can see their own requests (they are created through the function below)
drop policy if exists "Parents view own update requests" on public.profile_update_requests;
create policy "Parents view own update requests"
  on public.profile_update_requests for select
  to authenticated
  using (parent_id = auth.uid());

-- Admins can see and manage every request
drop policy if exists "Admins manage update requests" on public.profile_update_requests;
create policy "Admins manage update requests"
  on public.profile_update_requests for all
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Same name and arguments as before, so the app code does not change.
create or replace function public.request_child_update(p_student_id uuid, p_message text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_msg text := trim(coalesce(p_message, ''));
begin
  if length(v_msg) < 5 or length(v_msg) > 500 then
    raise exception 'Message must be 5 to 500 characters';
  end if;

  if not exists (
    select 1 from public.students s
    where s.id = p_student_id and s.parent_id = auth.uid()
  ) then
    raise exception 'Not allowed';
  end if;

  insert into public.profile_update_requests (student_id, parent_id, message)
  values (p_student_id, auth.uid(), v_msg);

  return 1;
end;
$$;

revoke all on function public.request_child_update(uuid, text) from public;
grant execute on function public.request_child_update(uuid, text) to authenticated;

notify pgrst, 'reload schema';