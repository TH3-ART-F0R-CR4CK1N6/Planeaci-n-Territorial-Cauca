-- Ejecutar en SQL Editor de Supabase (proyecto propio).
begin;
create table if not exists public.planner_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.planner_state (
  id text primary key check (id = 'territorial-2027'),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
alter table public.planner_admins enable row level security;
alter table public.planner_state enable row level security;
revoke all on public.planner_admins, public.planner_state from anon, authenticated;
grant select on public.planner_admins to authenticated;
grant select, insert, update on public.planner_state to authenticated;
drop policy if exists planner_admin_read_own on public.planner_admins;
create policy planner_admin_read_own on public.planner_admins for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists planner_state_read on public.planner_state;
create policy planner_state_read on public.planner_state for select to authenticated
  using (exists (select 1 from public.planner_admins a where a.user_id = (select auth.uid())));
drop policy if exists planner_state_insert on public.planner_state;
create policy planner_state_insert on public.planner_state for insert to authenticated
  with check (updated_by = (select auth.uid()) and exists (select 1 from public.planner_admins a where a.user_id = (select auth.uid())));
drop policy if exists planner_state_update on public.planner_state;
create policy planner_state_update on public.planner_state for update to authenticated
  using (exists (select 1 from public.planner_admins a where a.user_id = (select auth.uid())))
  with check (updated_by = (select auth.uid()) and exists (select 1 from public.planner_admins a where a.user_id = (select auth.uid())));
commit;
-- Después de crear un usuario en Authentication > Users:
-- insert into public.planner_admins (user_id) values ('UUID-DEL-USUARIO') on conflict do nothing;
