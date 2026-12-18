-- Permisos explícitos de la API (los proyectos nuevos de Supabase no los otorgan por defecto).
-- Las reglas RLS siguen decidiendo qué filas ve y modifica cada usuario.
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.pwe_settings, public.pwe_weddings, public.pwe_members, public.pwe_invitations,
  public.pwe_questionnaire, public.pwe_questionnaire_status, public.pwe_task_templates, public.pwe_tasks
  to authenticated;
grant select on public.pwe_admins, public.pwe_audit to authenticated;
revoke all on
  public.pwe_admins, public.pwe_settings, public.pwe_weddings, public.pwe_members, public.pwe_invitations,
  public.pwe_questionnaire, public.pwe_questionnaire_status, public.pwe_task_templates, public.pwe_tasks, public.pwe_audit
  from anon;
