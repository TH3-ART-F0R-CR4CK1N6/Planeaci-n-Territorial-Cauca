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
create index if not exists pt_events_date_idx on public.pt_events(event_date);
insert into public.pt_events (id,title,event_date,start_time,end_time,modality,location,speaker,organizer,audience,description,speaker_bio,highlighted) values (
 'agua-emprendimientos-2027-02-19',
 'El ciclo del agua y su relación con los emprendimientos sociales y el territorio',
 '2027-02-19','08:00','12:00','Presencial',
 'Auditorio del Comité de Cafeteros del Cauca, Popayán',
 'Ing. Fernando Sánchez Sánchez',
 'Programa de acompañamiento y fortalecimiento a los emprendimientos sociales del Cauca · Invitación de Néstor Hernando Vallejo Jaime, tutor de posgrado en Gestión de Proyectos Sostenibles',
 'Emprendedores sociales, líderes comunitarios y equipo técnico del programa en el Cauca',
 'En el marco del programa de acompañamiento y fortalecimiento a los emprendimientos sociales del departamento del Cauca, se extiende una invitación al ingeniero Fernando Sánchez Sánchez para abordar la importancia del ciclo del agua y su relación con los emprendimientos sociales y el territorio. El espacio propone reflexionar sobre la gestión del recurso hídrico y la sostenibilidad de las iniciativas territoriales.',
 'Ingeniero Fernando Sánchez Sánchez, invitado como conferencista. Su trayectoria y vinculación institucional están pendientes de confirmación con la organización.',true)
on conflict (id) do nothing;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('pt-event-banners','pt-event-banners',true,4194304,array['image/jpeg','image/png','image/webp']) on conflict (id) do update set public=true,file_size_limit=4194304,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists pt_event_banners_public on storage.objects;
create policy pt_event_banners_public on storage.objects for select to anon,authenticated using (bucket_id='pt-event-banners');
drop policy if exists pt_event_banners_admin_insert on storage.objects;
create policy pt_event_banners_admin_insert on storage.objects for insert to authenticated with check (bucket_id='pt-event-banners' and exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
drop policy if exists pt_event_banners_admin_delete on storage.objects;
create policy pt_event_banners_admin_delete on storage.objects for delete to authenticated using (bucket_id='pt-event-banners' and exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
commit;