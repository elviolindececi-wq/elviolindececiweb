-- 010 · Pagos de la pareja (lo pagado y el saldo) + historia de Instagram en "Ayer se casaron".

-- 1) Pagos: Ceci los carga; la pareja solo los ve.
create table if not exists public.pwe_payments (
  id         uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.pwe_weddings(id) on delete cascade,
  amount     numeric(14,2) not null check (amount > 0),
  paid_on    date not null default current_date,
  concept    text not null default 'Pago' check (char_length(concept) between 1 and 80),
  method     text check (char_length(method) <= 40),
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists pwe_payments_wedding on public.pwe_payments(wedding_id, paid_on);
alter table public.pwe_payments enable row level security;
drop policy if exists pwe_payments_read on public.pwe_payments;
create policy pwe_payments_read on public.pwe_payments for select to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_payments_admin on public.pwe_payments;
create policy pwe_payments_admin on public.pwe_payments for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());
revoke all on public.pwe_payments from anon;
grant select, insert, update, delete on public.pwe_payments to authenticated;

-- Fecha límite para el saldo (opcional, la ve la pareja).
alter table public.pwe_weddings add column if not exists balance_due_on date;

-- La seña cargada hasta ahora pasa a ser el primer pago.
insert into public.pwe_payments(wedding_id, amount, paid_on, concept, created_by)
  select id, deposit, created_at::date, 'Seña', created_by from public.pwe_weddings w
  where deposit > 0 and not exists (select 1 from public.pwe_payments p where p.wedding_id = w.id);

-- 2) Historia de Instagram (opcional) en la pieza "Ayer se casaron".
alter table public.pwe_welcome_cards add column if not exists story_path text check (char_length(story_path) <= 300);

drop function if exists public.pwe_record_card(uuid, text, text, text, text, text, text);
create or replace function public.pwe_record_card(wid uuid, p_kind text, p_name1 text, p_name2 text, p_version text, p_png text, p_pdf text, p_story text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid; pref text := wid::text || '/' || p_kind || '/';
begin
  if not public.pwe_is_admin() then raise exception 'Solo Ceci y su equipo generan tarjetas.' using errcode = '42501'; end if;
  if p_kind not in ('bienvenida','hoy','ayer') then raise exception 'Pieza inválida.'; end if;
  if not exists (select 1 from public.pwe_weddings where id = wid) then raise exception 'Boda inexistente.'; end if;
  if (p_png is not null and left(p_png, length(pref)) <> pref) or (p_pdf is not null and left(p_pdf, length(pref)) <> pref)
     or (p_story is not null and left(p_story, length(pref)) <> pref) then
    raise exception 'Ruta de archivo fuera de la carpeta de la boda.' using errcode = '42501';
  end if;
  insert into public.pwe_welcome_cards(wedding_id, kind, name1, name2, template_version, png_path, pdf_path, story_path, created_by, created_by_email)
  values (wid, p_kind, trim(p_name1), trim(p_name2), p_version, p_png, p_pdf, p_story, auth.uid(), (select email from auth.users where id = auth.uid()))
  returning id into cid;
  insert into public.pwe_card_status(wedding_id, kind, status) values (wid, p_kind, 'generated')
  on conflict (wedding_id, kind) do update set status = case when pwe_card_status.status = 'sent' then 'sent' else 'generated' end, updated_at = now();
  return cid;
end $$;
create or replace function public.pwe_record_welcome_card(wid uuid, p_name1 text, p_name2 text, p_version text, p_png text, p_pdf text)
returns uuid language sql security definer set search_path = public as $$
  select public.pwe_record_card(wid, 'bienvenida', p_name1, p_name2, p_version, p_png, p_pdf, null) $$;
revoke all on function public.pwe_record_card(uuid, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.pwe_record_card(uuid, text, text, text, text, text, text, text) to authenticated;
