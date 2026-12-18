-- =====================================================================
-- El Violín de Ceci · Private Wedding Experience · Fase 2 (MVP privado)
-- Proyecto Supabase: Web Ceci
--
-- Principios:
--   * Denegar por defecto: RLS activado en todas las tablas.
--   * Una pareja solo ve su boda (membresía activa en pwe_members).
--   * Paquete, estado, beneficios, roles, invitaciones y tareas de Ceci
--     solo se cambian desde el panel de administración (RLS de admin) o
--     funciones SECURITY DEFINER que validan permisos en el servidor.
--   * El acceso se concede solo aceptando una invitación individual,
--     vigente, no revocada, de un solo uso y con el mismo correo verificado.
-- =====================================================================

-- ---------- Tablas ----------------------------------------------------

create table if not exists public.pwe_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'admin' check (role in ('admin','team')),
  created_at timestamptz not null default now()
);

create table if not exists public.pwe_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.pwe_weddings (
  id             uuid primary key default gen_random_uuid(),
  partner1       text not null check (char_length(partner1) between 1 and 80),
  partner2       text not null check (char_length(partner2) between 1 and 80),
  wedding_at     timestamptz not null,
  time_zone      text not null default 'America/Asuncion',
  venue          text check (char_length(venue) <= 160),
  city           text check (char_length(city) <= 80),
  package        text not null check (package in ('signature','ensemble')),
  services       text[] not null default '{}',
  benefits       text[] not null default '{}',
  status         text not null default 'pending' check (status in ('pending','confirmed','cancelled','completed')),
  cover_path     text,
  welcome_letter text,
  admin_notes    text,
  created_by     uuid references auth.users(id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.pwe_members (
  wedding_id      uuid not null references public.pwe_weddings(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  email           text not null,
  role            text not null default 'couple' check (role in ('couple')),
  active          boolean not null default true,
  welcome_seen_at timestamptz,
  joined_at       timestamptz not null default now(),
  primary key (wedding_id, user_id)
);
create index if not exists pwe_members_user_idx on public.pwe_members(user_id);

create table if not exists public.pwe_invitations (
  id          uuid primary key default gen_random_uuid(),
  wedding_id  uuid not null references public.pwe_weddings(id) on delete cascade,
  email       text not null check (email = lower(email) and position('@' in email) > 1),
  token_hash  text not null unique,
  expires_at  timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id),
  revoked_at  timestamptz,
  created_by  uuid references auth.users(id),
  created_at  timestamptz not null default now()
);
create index if not exists pwe_invitations_wedding_idx on public.pwe_invitations(wedding_id);

create table if not exists public.pwe_questionnaire (
  wedding_id  uuid not null references public.pwe_weddings(id) on delete cascade,
  question_id smallint not null check (question_id between 1 and 8),
  answer      text not null default '' check (char_length(answer) <= 4000),
  updated_by  uuid references auth.users(id),
  updated_at  timestamptz not null default now(),
  primary key (wedding_id, question_id)
);

create table if not exists public.pwe_questionnaire_status (
  wedding_id   uuid primary key references public.pwe_weddings(id) on delete cascade,
  submitted_at timestamptz,
  submitted_by uuid references auth.users(id),
  reopened_at  timestamptz
);

create table if not exists public.pwe_task_templates (
  id          uuid primary key default gen_random_uuid(),
  milestone   text not null,
  title       text not null check (char_length(title) <= 160),
  description text check (char_length(description) <= 1000),
  assignee    text not null check (assignee in ('couple','admin')),
  offset_days integer not null,          -- días respecto de la boda (negativo = antes)
  packages    text[],                    -- null = todos los paquetes
  service     text,                      -- null = aplica siempre; si no, solo si la boda lo contrató
  sort        integer not null default 0,
  active      boolean not null default true
);

create table if not exists public.pwe_tasks (
  id           uuid primary key default gen_random_uuid(),
  wedding_id   uuid not null references public.pwe_weddings(id) on delete cascade,
  template_id  uuid references public.pwe_task_templates(id) on delete set null,
  milestone    text not null,
  title        text not null check (char_length(title) <= 160),
  description  text check (char_length(description) <= 1000),
  assignee     text not null check (assignee in ('couple','admin')),
  due_at       timestamptz,
  applicable   boolean not null default true,
  status       text not null default 'pending' check (status in ('pending','done')),
  completed_at timestamptz,
  completed_by uuid references auth.users(id),
  sort         integer not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists pwe_tasks_wedding_idx on public.pwe_tasks(wedding_id, sort);

create table if not exists public.pwe_audit (
  id         bigint generated always as identity primary key,
  actor      uuid,
  wedding_id uuid,
  action     text not null,
  target     text,
  at         timestamptz not null default now()
);

-- ---------- Funciones auxiliares (servidor) ----------------------------

create or replace function public.pwe_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pwe_admins where user_id = auth.uid() and role = 'admin');
$$;

create or replace function public.pwe_is_member(wid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pwe_members m
                 where m.wedding_id = wid and m.user_id = auth.uid() and m.active);
$$;

create or replace function public.pwe_log(wid uuid, act text, tgt text) returns void
language sql security definer set search_path = public as $$
  insert into public.pwe_audit(actor, wedding_id, action, target) values (auth.uid(), wid, act, tgt);
$$;
revoke execute on function public.pwe_log(uuid, text, text) from public, anon, authenticated;

create or replace function public.pwe_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists pwe_weddings_touch on public.pwe_weddings;
create trigger pwe_weddings_touch before update on public.pwe_weddings
  for each row execute function public.pwe_touch();

-- Respuestas: autor y fecha los pone el servidor; no se editan si ya se enviaron (salvo admin).
create or replace function public.pwe_questionnaire_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.pwe_is_admin() and exists (
       select 1 from public.pwe_questionnaire_status s
       where s.wedding_id = new.wedding_id and s.submitted_at is not null) then
    raise exception 'El cuestionario ya fue enviado a Ceci.' using errcode = '42501';
  end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists pwe_questionnaire_guard on public.pwe_questionnaire;
create trigger pwe_questionnaire_guard before insert or update on public.pwe_questionnaire
  for each row execute function public.pwe_questionnaire_guard();

-- ---------- RLS --------------------------------------------------------

alter table public.pwe_admins               enable row level security;
alter table public.pwe_settings             enable row level security;
alter table public.pwe_weddings             enable row level security;
alter table public.pwe_members              enable row level security;
alter table public.pwe_invitations          enable row level security;
alter table public.pwe_questionnaire        enable row level security;
alter table public.pwe_questionnaire_status enable row level security;
alter table public.pwe_task_templates       enable row level security;
alter table public.pwe_tasks                enable row level security;
alter table public.pwe_audit                enable row level security;

-- Admins: cada uno se ve a sí mismo; el alta se hace solo por SQL.
drop policy if exists pwe_admins_self on public.pwe_admins;
create policy pwe_admins_self on public.pwe_admins for select to authenticated
  using (user_id = auth.uid());

drop policy if exists pwe_settings_read on public.pwe_settings;
create policy pwe_settings_read on public.pwe_settings for select to authenticated using (true);
drop policy if exists pwe_settings_admin on public.pwe_settings;
create policy pwe_settings_admin on public.pwe_settings for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());

drop policy if exists pwe_weddings_read on public.pwe_weddings;
create policy pwe_weddings_read on public.pwe_weddings for select to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(id));
drop policy if exists pwe_weddings_admin on public.pwe_weddings;
create policy pwe_weddings_admin on public.pwe_weddings for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());

drop policy if exists pwe_members_read on public.pwe_members;
create policy pwe_members_read on public.pwe_members for select to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_members_admin on public.pwe_members;
create policy pwe_members_admin on public.pwe_members for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());

drop policy if exists pwe_invitations_admin on public.pwe_invitations;
create policy pwe_invitations_admin on public.pwe_invitations for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());

drop policy if exists pwe_q_read on public.pwe_questionnaire;
create policy pwe_q_read on public.pwe_questionnaire for select to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_q_insert on public.pwe_questionnaire;
create policy pwe_q_insert on public.pwe_questionnaire for insert to authenticated
  with check (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_q_update on public.pwe_questionnaire;
create policy pwe_q_update on public.pwe_questionnaire for update to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id))
  with check (public.pwe_is_admin() or public.pwe_is_member(wedding_id));

drop policy if exists pwe_qs_read on public.pwe_questionnaire_status;
create policy pwe_qs_read on public.pwe_questionnaire_status for select to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_qs_admin on public.pwe_questionnaire_status;
create policy pwe_qs_admin on public.pwe_questionnaire_status for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());

drop policy if exists pwe_tt_admin on public.pwe_task_templates;
create policy pwe_tt_admin on public.pwe_task_templates for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());

drop policy if exists pwe_tasks_read on public.pwe_tasks;
create policy pwe_tasks_read on public.pwe_tasks for select to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_tasks_admin on public.pwe_tasks;
create policy pwe_tasks_admin on public.pwe_tasks for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());

drop policy if exists pwe_audit_admin on public.pwe_audit;
create policy pwe_audit_admin on public.pwe_audit for select to authenticated
  using (public.pwe_is_admin());

-- Nada para anon.
revoke all on all tables in schema public from anon;

-- ---------- Funciones de negocio (RPC) --------------------------------

-- Crea las tareas de una boda a partir de las plantillas que aplican.
create or replace function public.pwe_generate_tasks(wid uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare w public.pwe_weddings; n integer;
begin
  if not public.pwe_is_admin() then raise exception 'Solo administración.' using errcode = '42501'; end if;
  select * into w from public.pwe_weddings where id = wid;
  if not found then raise exception 'Boda inexistente.'; end if;
  insert into public.pwe_tasks(wedding_id, template_id, milestone, title, description, assignee, due_at, sort)
  select wid, t.id, t.milestone, t.title, t.description, t.assignee,
         greatest(w.wedding_at + make_interval(days => t.offset_days), least(now(), w.wedding_at)), t.sort
  from public.pwe_task_templates t
  where t.active
    and (t.packages is null or w.package = any(t.packages))
    and (t.service is null or t.service = any(w.services))
    and not exists (select 1 from public.pwe_tasks x where x.wedding_id = wid and x.template_id = t.id);
  get diagnostics n = row_count;
  perform public.pwe_log(wid, 'tasks.generate', n::text);
  return n;
end $$;

-- Crea una invitación individual. Devuelve el token en claro UNA sola vez.
create or replace function public.pwe_create_invitation(wid uuid, invite_email text, valid_days integer default 14)
returns text language plpgsql security definer set search_path = public as $$
declare tok text; e text := lower(trim(invite_email));
begin
  if not public.pwe_is_admin() then raise exception 'Solo administración.' using errcode = '42501'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Correo inválido.'; end if;
  if valid_days not between 1 and 60 then raise exception 'Vigencia inválida.'; end if;
  if not exists (select 1 from public.pwe_weddings where id = wid) then raise exception 'Boda inexistente.'; end if;
  -- Una invitación vigente por correo y boda: las anteriores se revocan.
  update public.pwe_invitations set revoked_at = now()
   where wedding_id = wid and email = e and accepted_at is null and revoked_at is null;
  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.pwe_invitations(wedding_id, email, token_hash, expires_at, created_by)
  values (wid, e, encode(sha256(convert_to(tok, 'UTF8')), 'hex'), now() + make_interval(days => valid_days), auth.uid());
  perform public.pwe_log(wid, 'invitation.create', e);
  return tok;
end $$;

create or replace function public.pwe_revoke_invitation(inv uuid) returns void
language plpgsql security definer set search_path = public as $$
declare wid uuid;
begin
  if not public.pwe_is_admin() then raise exception 'Solo administración.' using errcode = '42501'; end if;
  update public.pwe_invitations set revoked_at = now()
   where id = inv and accepted_at is null and revoked_at is null returning wedding_id into wid;
  if wid is null then raise exception 'La invitación no está vigente.'; end if;
  perform public.pwe_log(wid, 'invitation.revoke', inv::text);
end $$;

-- La pareja acepta la invitación con su propia cuenta (correo verificado).
create or replace function public.pwe_accept_invitation(token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.pwe_invitations; u_email text; u_confirmed timestamptz; w_status text;
begin
  if auth.uid() is null then raise exception 'Iniciá sesión primero.' using errcode = '42501'; end if;
  select lower(email), email_confirmed_at into u_email, u_confirmed from auth.users where id = auth.uid();
  if u_confirmed is null then raise exception 'Tu correo todavía no está verificado.' using errcode = '42501'; end if;
  select * into inv from public.pwe_invitations
   where token_hash = encode(sha256(convert_to(coalesce(token,''), 'UTF8')), 'hex')
   for update;
  if not found then raise exception 'La invitación no es válida.' using errcode = '42501'; end if;
  if inv.revoked_at is not null then raise exception 'Esta invitación fue anulada.' using errcode = '42501'; end if;
  if inv.accepted_at is not null then raise exception 'Esta invitación ya fue usada.' using errcode = '42501'; end if;
  if inv.expires_at < now() then raise exception 'Esta invitación venció. Pedile una nueva a Ceci.' using errcode = '42501'; end if;
  if inv.email <> u_email then raise exception 'Esta invitación es para otro correo.' using errcode = '42501'; end if;
  select status into w_status from public.pwe_weddings where id = inv.wedding_id;
  if w_status <> 'confirmed' then raise exception 'La reserva todavía no está confirmada.' using errcode = '42501'; end if;

  insert into public.pwe_members(wedding_id, user_id, email)
  values (inv.wedding_id, auth.uid(), u_email)
  on conflict (wedding_id, user_id) do update set active = true;
  update public.pwe_invitations set accepted_at = now(), accepted_by = auth.uid() where id = inv.id;
  perform public.pwe_log(inv.wedding_id, 'invitation.accept', u_email);
  return inv.wedding_id;
end $$;

-- La pareja completa (o desmarca) solo SUS tareas.
create or replace function public.pwe_set_task_done(task uuid, done boolean) returns void
language plpgsql security definer set search_path = public as $$
declare t public.pwe_tasks;
begin
  select * into t from public.pwe_tasks where id = task;
  if not found then raise exception 'Tarea inexistente.'; end if;
  if not public.pwe_is_admin() then
    if not public.pwe_is_member(t.wedding_id) then raise exception 'Sin acceso.' using errcode = '42501'; end if;
    if t.assignee <> 'couple' then raise exception 'Esta tarea la completa Ceci.' using errcode = '42501'; end if;
  end if;
  update public.pwe_tasks
     set status = case when done then 'done' else 'pending' end,
         completed_at = case when done then now() else null end,
         completed_by = case when done then auth.uid() else null end
   where id = task;
  perform public.pwe_log(t.wedding_id, case when done then 'task.done' else 'task.undo' end, task::text);
end $$;

create or replace function public.pwe_submit_questionnaire(wid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.pwe_is_member(wid) or public.pwe_is_admin()) then raise exception 'Sin acceso.' using errcode = '42501'; end if;
  if (select count(*) from public.pwe_questionnaire where wedding_id = wid and char_length(trim(answer)) > 0) < 8 then
    raise exception 'Faltan respuestas: completen las 8 preguntas antes de enviar.';
  end if;
  insert into public.pwe_questionnaire_status(wedding_id, submitted_at, submitted_by)
  values (wid, now(), auth.uid())
  on conflict (wedding_id) do update set submitted_at = now(), submitted_by = auth.uid();
  -- Marca automáticamente la tarea del cuestionario, si existe.
  update public.pwe_tasks set status = 'done', completed_at = now(), completed_by = auth.uid()
   where wedding_id = wid and milestone = 'Cuestionario inicial' and status = 'pending';
  perform public.pwe_log(wid, 'questionnaire.submit', null);
end $$;

create or replace function public.pwe_reopen_questionnaire(wid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pwe_is_admin() then raise exception 'Solo administración.' using errcode = '42501'; end if;
  update public.pwe_questionnaire_status set submitted_at = null, reopened_at = now() where wedding_id = wid;
  perform public.pwe_log(wid, 'questionnaire.reopen', null);
end $$;

create or replace function public.pwe_mark_welcome_seen(wid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.pwe_members set welcome_seen_at = coalesce(welcome_seen_at, now())
   where wedding_id = wid and user_id = auth.uid() and active;
end $$;

revoke execute on function public.pwe_generate_tasks(uuid), public.pwe_create_invitation(uuid, text, integer),
  public.pwe_revoke_invitation(uuid), public.pwe_accept_invitation(text), public.pwe_set_task_done(uuid, boolean),
  public.pwe_submit_questionnaire(uuid), public.pwe_reopen_questionnaire(uuid), public.pwe_mark_welcome_seen(uuid)
  from public, anon;
grant execute on function public.pwe_generate_tasks(uuid), public.pwe_create_invitation(uuid, text, integer),
  public.pwe_revoke_invitation(uuid), public.pwe_accept_invitation(text), public.pwe_set_task_done(uuid, boolean),
  public.pwe_submit_questionnaire(uuid), public.pwe_reopen_questionnaire(uuid), public.pwe_mark_welcome_seen(uuid),
  public.pwe_is_admin(), public.pwe_is_member(uuid)
  to authenticated;

-- ---------- Storage: portadas privadas ---------------------------------
-- Bucket privado "pwe-private"; ruta {wedding_id}/cover/{archivo}.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
    values ('pwe-private', 'pwe-private', false, 8388608, array['image/jpeg','image/png','image/webp'])
    on conflict (id) do nothing;

    execute 'drop policy if exists pwe_files_read on storage.objects';
    execute $p$create policy pwe_files_read on storage.objects for select to authenticated
      using (bucket_id = 'pwe-private' and (public.pwe_is_admin()
             or public.pwe_is_member(((storage.foldername(name))[1])::uuid)))$p$;
    execute 'drop policy if exists pwe_files_admin_write on storage.objects';
    execute $p$create policy pwe_files_admin_write on storage.objects for insert to authenticated
      with check (bucket_id = 'pwe-private' and public.pwe_is_admin())$p$;
    execute 'drop policy if exists pwe_files_admin_update on storage.objects';
    execute $p$create policy pwe_files_admin_update on storage.objects for update to authenticated
      using (bucket_id = 'pwe-private' and public.pwe_is_admin())$p$;
    execute 'drop policy if exists pwe_files_admin_delete on storage.objects';
    execute $p$create policy pwe_files_admin_delete on storage.objects for delete to authenticated
      using (bucket_id = 'pwe-private' and public.pwe_is_admin())$p$;
  end if;
end $$;

-- ---------- Contenido inicial -----------------------------------------

insert into public.pwe_settings(key, value) values
('welcome_letter', to_jsonb(
'Hay fechas que, incluso antes de llegar, ya tienen su propia magia. La de ustedes es una de ellas.

Gracias por elegirme para acompañar musicalmente uno de los días más importantes de sus vidas. A partir de hoy, tenemos algo muy especial por construir juntos. Vamos a descubrir canciones, imaginar momentos y darle una identidad musical a cada capítulo de su celebración. Pero, sobre todo, vamos a crear recuerdos.

Quiero que disfruten de este proceso con la tranquilidad de saber que cuentan conmigo. No necesitan tener todas las canciones elegidas ni todas las respuestas. Para eso también estoy acá.

Mi deseo es que, cuando llegue el gran día, cada nota se sienta tan propia de ustedes que no puedan imaginar ese momento sonando de otra manera. Bienvenidos a El Violín de Ceci. Qué ilusión comenzar este camino juntos.'::text)),
('review_url', to_jsonb('https://g.page/r/Cfdemfq4x3GZEBM/review'::text)),
('packages', '{"signature":{"label":"Signature","benefits":["dedicatoria","video_privado","presentacion_repertorio"]},"ensemble":{"label":"Ensemble","benefits":[]}}'::jsonb),
('services', '["previa","ceremonia_religiosa","ceremonia_civil","cocktail","cena","primer_baile","momento_wow"]'::jsonb)
on conflict (key) do nothing;

insert into public.pwe_task_templates(milestone, title, description, assignee, offset_days, sort)
select * from (values
  ('Reserva confirmada',      'Confirmar la reserva de la fecha',                    'Ceci registra la seña y confirma la fecha.',                         'admin',  -365, 10),
  ('Firma del contrato',      'Firmar el contrato',                                   'Contrato firmado por la pareja y por Ceci.',                          'admin',  -350, 20),
  ('Cuestionario inicial',    'Completar Before the First Note',                      'Las 8 preguntas sobre su historia, antes de diseñar la banda sonora.', 'couple', -330, 30),
  ('Primera reunión musical', 'Agendar la primera reunión musical',                   'Una charla para conocer la historia y el estilo de la boda.',         'couple', -300, 40),
  ('Selección de repertorio', 'Proponer canciones para cada momento',                 'Sugerencias de la pareja para los momentos contratados.',             'couple', -150, 50),
  ('Selección de repertorio', 'Aprobar el repertorio',                                'Ceci revisa y aprueba el repertorio final.',                          'admin',   -90, 60),
  ('Validación del protocolo','Validar el protocolo de la ceremonia',                 'Orden de entradas y tiempos con el celebrante o la planner.',          'admin',   -60, 70),
  ('Coordinación técnica',    'Coordinar sonido, espacio y horarios con el lugar',   'Requerimientos técnicos y logística del día.',                        'admin',   -30, 80),
  ('Confirmación final',      'Confirmar horarios y últimos detalles',                'Repaso final con la pareja.',                                          'couple',   -7, 90),
  ('Día de la boda',          'El gran día',                                          'La música en vivo de su boda.',                                       'admin',     0, 100)
) v(milestone, title, description, assignee, offset_days, sort)
where not exists (select 1 from public.pwe_task_templates);

-- ---------- Alta inicial de la administradora ---------------------------
-- La cuenta de Ceci queda como admin al crearse (solo puede iniciar sesión
-- quien tenga acceso a ese correo). Otros miembros del equipo se agregan por SQL.
create or replace function public.pwe_bootstrap_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = 'elviolindececi@gmail.com' then
    insert into public.pwe_admins(user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.pwe_bootstrap_admin() from public, anon, authenticated;
drop trigger if exists pwe_bootstrap_admin on auth.users;
create trigger pwe_bootstrap_admin after insert on auth.users
  for each row execute function public.pwe_bootstrap_admin();
insert into public.pwe_admins(user_id, role)
  select id, 'admin' from auth.users where lower(email) = 'elviolindececi@gmail.com'
  on conflict do nothing;
