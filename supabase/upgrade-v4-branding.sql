-- Ejecutar después de schema.sql. Independiente de upgrade-v3.sql.
-- Contiene solamente logos de publicación pública; no datos privados.
begin;
create table if not exists public.pt_branding (
 id text primary key check (id='main'),
 logos jsonb not null check (jsonb_typeof(logos)='array' and jsonb_array_length(logos)<=24 and octet_length(logos::text)<=2200000),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null
);
alter table public.pt_branding enable row level security;
revoke all on public.pt_branding from public,anon,authenticated;
grant select(id,logos) on public.pt_branding to anon;
grant select on public.pt_branding to authenticated;
grant insert,update on public.pt_branding to authenticated;
drop policy if exists pt_branding_public_read on public.pt_branding;
create policy pt_branding_public_read on public.pt_branding for select to anon,authenticated using (id='main');
drop policy if exists pt_branding_admin_insert on public.pt_branding;
create policy pt_branding_admin_insert on public.pt_branding for insert to authenticated
with check (id='main' and updated_by=(select auth.uid()) and exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
drop policy if exists pt_branding_admin_update on public.pt_branding;
create policy pt_branding_admin_update on public.pt_branding for update to authenticated
using (id='main' and exists(select 1 from public.planner_admins where user_id=(select auth.uid())))
with check (id='main' and updated_by=(select auth.uid()) and exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
commit;
