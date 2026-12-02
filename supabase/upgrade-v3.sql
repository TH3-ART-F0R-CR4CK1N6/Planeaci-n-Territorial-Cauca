-- Ejecutar DESPUÉS de supabase/schema.sql. No elimina datos existentes.
begin;
create table if not exists public.pt_surveys (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(title) between 1 and 150),
 sede text not null check (sede in ('popayan','elbordo','santander')),
 questions jsonb not null check (jsonb_typeof(questions)='array' and jsonb_array_length(questions) between 1 and 12),
 published boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.pt_survey_answers (
 id uuid primary key default gen_random_uuid(),
 survey_id uuid not null references public.pt_surveys(id) on delete cascade,
 answers jsonb not null check (jsonb_typeof(answers)='array'),
 created_at timestamptz not null default now()
);
create index if not exists pt_answers_survey_idx on public.pt_survey_answers(survey_id);
alter table public.pt_surveys enable row level security;
alter table public.pt_survey_answers enable row level security;
revoke all on public.pt_surveys,public.pt_survey_answers from public,anon,authenticated;
grant select,insert,update on public.pt_surveys to authenticated;
grant select on public.pt_survey_answers to authenticated;
drop policy if exists pt_surveys_admin on public.pt_surveys;
create policy pt_surveys_admin on public.pt_surveys for all to authenticated
 using (exists(select 1 from public.planner_admins where user_id=(select auth.uid())))
 with check (exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
drop policy if exists pt_answers_admin on public.pt_survey_answers;
create policy pt_answers_admin on public.pt_survey_answers for select to authenticated
 using (exists(select 1 from public.planner_admins where user_id=(select auth.uid())));

create or replace function public.pt_get_survey(p_id uuid) returns jsonb
language sql stable security definer set search_path=''
as $$
 select jsonb_build_object('title',s.title,'questions',s.questions)
 from public.pt_surveys s where s.id=p_id and s.published;
$$;
create or replace function public.pt_submit_survey(p_id uuid,p_answers jsonb) returns void
language plpgsql security definer set search_path=''
as $$
declare qs jsonb; i integer; answer jsonb;
begin
 select questions into qs from public.pt_surveys where id=p_id and published for share;
 if qs is null then raise exception 'Encuesta cerrada o inexistente'; end if;
 if p_answers is null or jsonb_typeof(p_answers) is distinct from 'array' then raise exception 'Respuestas inválidas'; end if;
 if jsonb_array_length(p_answers)<>jsonb_array_length(qs) then raise exception 'Responde todas las preguntas'; end if;
 for i in 0..jsonb_array_length(qs)-1 loop
   answer:=p_answers->i;
   if jsonb_typeof(answer) is distinct from 'string' or not coalesce((qs->i->'options') @> jsonb_build_array(answer),false) then raise exception 'Opción inválida'; end if;
 end loop;
 insert into public.pt_survey_answers(survey_id,answers) values(p_id,p_answers);
end; $$;
create or replace function public.pt_survey_results(p_id uuid) returns jsonb
language sql stable security invoker set search_path=''
as $$
 select jsonb_build_object('total',(select count(*) from public.pt_survey_answers where survey_id=p_id),
 'questions',coalesce((select jsonb_agg(jsonb_build_object('label',q.value->>'label','options',
   (select jsonb_agg(jsonb_build_object('label',o.value,'count',
      (select count(*) from public.pt_survey_answers a where a.survey_id=p_id and a.answers->>((q.ordinality-1)::integer)=o.value))
      order by o.ordinality) from jsonb_array_elements_text(q.value->'options') with ordinality o(value,ordinality)))
   order by q.ordinality) from jsonb_array_elements(s.questions) with ordinality q(value,ordinality)),'[]'::jsonb))
 from public.pt_surveys s where s.id=p_id;
$$;
revoke all on function public.pt_get_survey(uuid),public.pt_submit_survey(uuid,jsonb),public.pt_survey_results(uuid) from public,anon,authenticated;
grant execute on function public.pt_get_survey(uuid),public.pt_submit_survey(uuid,jsonb) to anon,authenticated;
grant execute on function public.pt_survey_results(uuid) to authenticated;

-- Bucket privado, con límites también en servidor. No se permiten HTML/SVG/ejecutables.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('pt-evidencias','pt-evidencias',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists pt_evidence_read on storage.objects;
create policy pt_evidence_read on storage.objects for select to authenticated
 using(bucket_id='pt-evidencias' and exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
drop policy if exists pt_evidence_insert on storage.objects;
create policy pt_evidence_insert on storage.objects for insert to authenticated
 with check(bucket_id='pt-evidencias' and exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
drop policy if exists pt_evidence_delete on storage.objects;
create policy pt_evidence_delete on storage.objects for delete to authenticated
 using(bucket_id='pt-evidencias' and exists(select 1 from public.planner_admins where user_id=(select auth.uid())));
commit;