-- Corrige los permisos requeridos por INSERT ... ON CONFLICT DO UPDATE.
-- Mantiene las políticas RLS existentes: solo los administradores pueden escribir.
begin;
grant select on public.pt_branding to authenticated;
grant insert, update on public.pt_branding to authenticated;
commit;
