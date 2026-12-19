-- 008 · Tarjeta de bienvenida (Novias VIP)
-- WhatsApp de la pareja, historial de tarjetas (sin sobrescribir), estado de la bienvenida
-- y PDF habilitado en el bucket privado. Todo lo de tarjetas es solo para administración.

-- 1) WhatsApp de la pareja en la ficha (lo carga Ceci).
alter table public.pwe_weddings
  add column if not exists couple_phone text check (char_length(couple_phone) <= 40);

-- 2) Estado de la bienvenida (privado del equipo).
alter table public.pwe_wedding_private
  add column if not exists welcome_status text not null default 'pending'
    check (welcome_status in ('pending','generated','sent')),
  add column if not exists welcome_sent_at timestamptz,
  add column if not exists welcome_sent_by uuid references auth.users(id);

-- 3) Historial de tarjetas: cada generación es una fila nueva; no se edita ni se borra desde la app.
create table if not exists public.pwe_welcome_cards (
  id               uuid primary key default gen_random_uuid(),
  wedding_id       uuid not null references public.pwe_weddings(id) on delete cascade,
  name1            text not null check (char_length(name1) between 1 and 80),
  name2            text not null check (char_length(name2) between 1 and 80),
  template_version text not null check (char_length(template_version) <= 40),
  png_path         text check (char_length(png_path) <= 300),
  pdf_path         text check (char_length(pdf_path) <= 300),
  created_by       uuid not null default auth.uid() references auth.users(id),
  created_by_email text,
  created_at       timestamptz not null default now()
);
create index if not exists pwe_welcome_cards_wedding on public.pwe_welcome_cards(wedding_id, created_at desc);
alter table public.pwe_welcome_cards enable row level security;
drop policy if exists pwe_welcome_cards_admin_read on public.pwe_welcome_cards;
create policy pwe_welcome_cards_admin_read on public.pwe_welcome_cards for select to authenticated
  using (public.pwe_is_admin());
revoke all on public.pwe_welcome_cards from anon, authenticated;
grant select on public.pwe_welcome_cards to authenticated;

-- Registra una tarjeta generada (los archivos deben estar en la carpeta privada de esa boda).
create or replace function public.pwe_record_welcome_card(wid uuid, p_name1 text, p_name2 text, p_version text, p_png text, p_pdf text)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid; pref text := wid::text || '/bienvenida/';
begin
  if not public.pwe_is_admin() then raise exception 'Solo Ceci y su equipo generan tarjetas.' using errcode = '42501'; end if;
  if not exists (select 1 from public.pwe_weddings where id = wid) then raise exception 'Boda inexistente.'; end if;
  if (p_png is not null and left(p_png, length(pref)) <> pref) or (p_pdf is not null and left(p_pdf, length(pref)) <> pref) then
    raise exception 'Ruta de archivo fuera de la carpeta de la boda.' using errcode = '42501';
  end if;
  insert into public.pwe_welcome_cards(wedding_id, name1, name2, template_version, png_path, pdf_path, created_by, created_by_email)
  values (wid, trim(p_name1), trim(p_name2), p_version, p_png, p_pdf, auth.uid(), (select email from auth.users where id = auth.uid()))
  returning id into cid;
  insert into public.pwe_wedding_private(wedding_id, welcome_status) values (wid, 'generated')
  on conflict (wedding_id) do update set welcome_status = case when pwe_wedding_private.welcome_status = 'sent' then 'sent' else 'generated' end,
    updated_at = now();
  return cid;
end $$;

-- Cambia el estado manualmente (p. ej. "envío confirmado").
create or replace function public.pwe_set_welcome_status(wid uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pwe_is_admin() then raise exception 'Solo Ceci y su equipo.' using errcode = '42501'; end if;
  if p_status not in ('pending','generated','sent') then raise exception 'Estado inválido.'; end if;
  insert into public.pwe_wedding_private(wedding_id, welcome_status) values (wid, p_status)
  on conflict (wedding_id) do update set welcome_status = excluded.welcome_status, updated_at = now();
  update public.pwe_wedding_private
     set welcome_sent_at = case when p_status = 'sent' then now() else null end,
         welcome_sent_by = case when p_status = 'sent' then auth.uid() else null end
   where wedding_id = wid;
end $$;

revoke all on function public.pwe_record_welcome_card(uuid, text, text, text, text, text) from public, anon;
revoke all on function public.pwe_set_welcome_status(uuid, text) from public, anon;
grant execute on function public.pwe_record_welcome_card(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.pwe_set_welcome_status(uuid, text) to authenticated;

-- 4) El bucket privado acepta también PDF.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf'] where id = 'pwe-private';
  end if;
end $$;
