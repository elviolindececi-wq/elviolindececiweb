-- 009 · Tres piezas para la pareja: Bienvenida, "Hoy es el día" y "Ayer se casaron".
-- Cada pieza tiene su historial y su estado (pendiente / generada / envío confirmado). Solo administración.

alter table public.pwe_welcome_cards
  add column if not exists kind text not null default 'bienvenida' check (kind in ('bienvenida','hoy','ayer'));

create table if not exists public.pwe_card_status (
  wedding_id uuid not null references public.pwe_weddings(id) on delete cascade,
  kind       text not null check (kind in ('bienvenida','hoy','ayer')),
  status     text not null default 'pending' check (status in ('pending','generated','sent')),
  sent_at    timestamptz,
  sent_by    uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  primary key (wedding_id, kind)
);
alter table public.pwe_card_status enable row level security;
drop policy if exists pwe_card_status_admin_read on public.pwe_card_status;
create policy pwe_card_status_admin_read on public.pwe_card_status for select to authenticated using (public.pwe_is_admin());
revoke all on public.pwe_card_status from anon, authenticated;
grant select on public.pwe_card_status to authenticated;

-- Trae el estado de la bienvenida que ya existía.
insert into public.pwe_card_status(wedding_id, kind, status, sent_at, sent_by)
  select wedding_id, 'bienvenida', welcome_status, welcome_sent_at, welcome_sent_by
  from public.pwe_wedding_private where welcome_status <> 'pending'
on conflict (wedding_id, kind) do nothing;

create or replace function public.pwe_record_card(wid uuid, p_kind text, p_name1 text, p_name2 text, p_version text, p_png text, p_pdf text)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid; pref text := wid::text || '/' || p_kind || '/';
begin
  if not public.pwe_is_admin() then raise exception 'Solo Ceci y su equipo generan tarjetas.' using errcode = '42501'; end if;
  if p_kind not in ('bienvenida','hoy','ayer') then raise exception 'Pieza inválida.'; end if;
  if not exists (select 1 from public.pwe_weddings where id = wid) then raise exception 'Boda inexistente.'; end if;
  if (p_png is not null and left(p_png, length(pref)) <> pref) or (p_pdf is not null and left(p_pdf, length(pref)) <> pref) then
    raise exception 'Ruta de archivo fuera de la carpeta de la boda.' using errcode = '42501';
  end if;
  insert into public.pwe_welcome_cards(wedding_id, kind, name1, name2, template_version, png_path, pdf_path, created_by, created_by_email)
  values (wid, p_kind, trim(p_name1), trim(p_name2), p_version, p_png, p_pdf, auth.uid(), (select email from auth.users where id = auth.uid()))
  returning id into cid;
  insert into public.pwe_card_status(wedding_id, kind, status) values (wid, p_kind, 'generated')
  on conflict (wedding_id, kind) do update set status = case when pwe_card_status.status = 'sent' then 'sent' else 'generated' end, updated_at = now();
  return cid;
end $$;

create or replace function public.pwe_set_card_status(wid uuid, p_kind text, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pwe_is_admin() then raise exception 'Solo Ceci y su equipo.' using errcode = '42501'; end if;
  if p_kind not in ('bienvenida','hoy','ayer') or p_status not in ('pending','generated','sent') then raise exception 'Estado inválido.'; end if;
  insert into public.pwe_card_status(wedding_id, kind, status, sent_at, sent_by)
  values (wid, p_kind, p_status, case when p_status = 'sent' then now() end, case when p_status = 'sent' then auth.uid() end)
  on conflict (wedding_id, kind) do update set status = excluded.status, sent_at = excluded.sent_at, sent_by = excluded.sent_by, updated_at = now();
end $$;

-- Las funciones anteriores siguen funcionando (bienvenida).
create or replace function public.pwe_record_welcome_card(wid uuid, p_name1 text, p_name2 text, p_version text, p_png text, p_pdf text)
returns uuid language sql security definer set search_path = public as $$
  select public.pwe_record_card(wid, 'bienvenida', p_name1, p_name2, p_version, p_png, p_pdf) $$;
create or replace function public.pwe_set_welcome_status(wid uuid, p_status text) returns void
language sql security definer set search_path = public as $$ select public.pwe_set_card_status(wid, 'bienvenida', p_status) $$;

revoke all on function public.pwe_record_card(uuid, text, text, text, text, text, text) from public, anon;
revoke all on function public.pwe_set_card_status(uuid, text, text) from public, anon;
grant execute on function public.pwe_record_card(uuid, text, text, text, text, text, text) to authenticated;
grant execute on function public.pwe_set_card_status(uuid, text, text) to authenticated;
