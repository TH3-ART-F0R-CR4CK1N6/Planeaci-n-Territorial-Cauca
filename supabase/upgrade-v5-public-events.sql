-- Ejecutar después de schema.sql. Agenda pública independiente del plan operativo.
-- Mantiene un evento inicial en el código como respaldo para instalaciones sin migración.
begin;
create table if not exists public.pt_events (
 id text primary key,
 title text not null check (char_length(title) between 1 and 180),
 event_date date not null,
 start_time time not null,
 end_time time not null,
 modality text not null default 'Presencial',
 location text not null default '',
 speaker text not null default '',
 organizer text not null default '',
 audience text not null default '',
 description text not null default '',
 speaker_bio text not null default '',
 speaker_source text not null default '',
 banner_url text not null default '',
 highlighted boolean not null default false,
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null,
 check(end_time > start_time),
 check(char_length(description)<=4000),
 check(char_length(speaker_bio)<=2000),
 check(char_length(banner_url)<=2048)
);
alter table public.pt_events enable row level security;
revoke all on public.pt_events from public,anon,authenticated;
grant select on public.pt_events to anon,authenticated;
grant insert,update,delete on public.pt_events to authenticated;
drop policy if exists pt_events_public_read on public.pt_events;
create policy pt_events_public_read on public.pt_events for select to anon,authenticated using (true);
drop policy if exists pt_events_admin_insert on public.pt_events;
create policy pt_events_admin_insert on public.pt_events for insert to authenticated
 with check (updated_by=(select auth.uid()) and exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
drop policy if exists pt_events_admin_update on public.pt_events;
create policy pt_events_admin_update on public.pt_events for update to authenticated
 using (exists(select 1 from public.planner_admins where user_id=(select auth.uid())))
 with check (updated_by=(select auth.uid()) and exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
drop policy if exists pt_events_admin_delete on public.pt_events;
create policy pt_events_admin_delete on public.pt_events for delete to authenticated
 using (exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
commit;