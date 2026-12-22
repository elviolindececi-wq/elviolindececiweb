-- 026 · El contrato se habilita cuando Ceci lo envía, y la pareja puede dejar notas sobre el texto.
alter table public.pwe_weddings add column if not exists contract_sent_at timestamptz;
-- Datos de quienes firman, que la pareja puede adelantar (opcional) mientras Ceci prepara el contrato.
alter table public.pwe_weddings add column if not exists contract_signers jsonb not null default '{}'::jsonb;

create or replace function public.pwe_set_contract_signers(wid uuid, n1 text, c1 text, n2 text, c2 text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.pwe_is_member(wid) then raise exception 'Solo la pareja puede cargar sus datos.' using errcode = '42501'; end if;
  if exists (select 1 from public.pwe_contracts where wedding_id = wid) then raise exception 'El contrato ya fue aceptado.' using errcode = '22023'; end if;
  n1 := left(trim(coalesce(n1, '')), 120); n2 := left(trim(coalesce(n2, '')), 120);
  c1 := left(trim(coalesce(c1, '')), 15); c2 := left(trim(coalesce(c2, '')), 15);
  if (c1 <> '' and c1 !~ '^[0-9][0-9.]{2,14}$') or (c2 <> '' and c2 !~ '^[0-9][0-9.]{2,14}$') then raise exception 'Revisen los números de cédula (solo números).' using errcode = '22023'; end if;
  update public.pwe_weddings set contract_signers = jsonb_build_object('n1', n1, 'c1', c1, 'n2', n2, 'c2', c2, 'at', now()) where id = wid;
  perform public.pwe_log(wid, 'contract.signers', null);
end $$;
revoke all on function public.pwe_set_contract_signers(uuid, text, text, text, text) from public, anon;
grant execute on function public.pwe_set_contract_signers(uuid, text, text, text, text) to authenticated;

create or replace function public.pwe_contract_preview(wid uuid, n1 text default '', c1 text default '', n2 text default '', c2 text default '') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r record; k public.pwe_contracts; sg jsonb;
begin
  if not (public.pwe_is_member(wid) or public.pwe_is_admin()) then raise exception 'Sin acceso.' using errcode = '42501'; end if;
  sg := coalesce((select contract_signers from public.pwe_weddings where id = wid), '{}'::jsonb);
  n1 := coalesce(nullif(trim(n1), ''), nullif(sg->>'n1', ''), ''); c1 := coalesce(nullif(trim(c1), ''), nullif(sg->>'c1', ''), '');
  n2 := coalesce(nullif(trim(n2), ''), nullif(sg->>'n2', ''), ''); c2 := coalesce(nullif(trim(c2), ''), nullif(sg->>'c2', ''), '');
  select * into k from public.pwe_contracts where wedding_id = wid;
  if not found and not public.pwe_is_admin() and (select contract_sent_at from public.pwe_weddings where id = wid) is null then
    return jsonb_build_object('pending', true);
  end if;
  if found then return jsonb_build_object('body', k.body, 'hash', k.body_sha256, 'missing', '[]'::jsonb, 'fixed', true, 'fields', public.pwe_contract_fields(wid)); end if;
  select * into r from public.pwe_contract_render(wid, n1, c1, n2, c2, now());
  return jsonb_build_object('body', r.body, 'hash', encode(sha256(convert_to(r.body, 'UTF8')), 'hex'), 'missing', to_jsonb(r.missing), 'fixed', false, 'fields', public.pwe_contract_fields(wid), 'signers', sg);
end $$;

create or replace function public.pwe_accept_contract(wid uuid, p_slot int, n1 text, c1 text, n2 text, c2 text, p_hash text, p_ua text default null) returns int
language plpgsql security definer set search_path = public as $$
declare r record; h text; k public.pwe_contracts; w public.pwe_weddings; hdr json; ip text; n int;
begin
  if not public.pwe_is_member(wid) then raise exception 'Solo la pareja puede aceptar su contrato.' using errcode = '42501'; end if;
  if p_slot not in (1, 2) then raise exception 'Firma inválida.' using errcode = '22023'; end if;
  select * into k from public.pwe_contracts where wedding_id = wid for update;
  if not found then
    if (select contract_sent_at from public.pwe_weddings where id = wid) is null then raise exception 'Ceci todavía está preparando su contrato.' using errcode = '22023'; end if;
    n1 := trim(coalesce(n1, '')); n2 := trim(coalesce(n2, '')); c1 := trim(coalesce(c1, '')); c2 := trim(coalesce(c2, ''));
    if char_length(n1) < 5 or n1 !~ ' ' or char_length(n2) < 5 or n2 !~ ' ' then raise exception 'Escriban nombre y apellido completos de los dos.' using errcode = '22023'; end if;
    if c1 !~ '^[0-9][0-9.]{2,14}$' or c2 !~ '^[0-9][0-9.]{2,14}$' then raise exception 'Revisen los números de cédula (solo números).' using errcode = '22023'; end if;
    select * into r from public.pwe_contract_render(wid, n1, c1, n2, c2, now());
    if array_length(r.missing, 1) > 0 then raise exception 'Falta que Ceci complete %.', array_to_string(r.missing, ', ') using errcode = '22023'; end if;
    h := encode(sha256(convert_to(r.body, 'UTF8')), 'hex');
    if p_hash is distinct from h then raise exception 'El contrato cambió mientras lo leían. Revísenlo de nuevo antes de aceptar.' using errcode = '40001'; end if;
    insert into public.pwe_contracts(wedding_id, signer1_name, signer1_ci, signer2_name, signer2_ci, body, body_sha256)
    values (wid, n1, c1, n2, c2, r.body, h) returning * into k;
  else
    if p_hash is distinct from k.body_sha256 then raise exception 'El contrato cambió mientras lo leían. Revísenlo de nuevo antes de aceptar.' using errcode = '40001'; end if;
  end if;
  if exists (select 1 from public.pwe_contract_signatures where contract_id = k.id and slot = p_slot) then
    raise exception 'Esta parte del contrato ya fue aceptada.' using errcode = '23505';
  end if;
  begin hdr := current_setting('request.headers', true)::json; exception when others then hdr := null; end;
  ip := coalesce(nullif(split_part(hdr ->> 'x-forwarded-for', ',', 1), ''), hdr ->> 'x-real-ip');
  insert into public.pwe_contract_signatures(contract_id, slot, accepted_by, accepted_email, ip, user_agent)
  values (k.id, p_slot, auth.uid(), (select email from public.pwe_members where wedding_id = wid and user_id = auth.uid() limit 1), nullif(trim(ip), ''), left(p_ua, 400));
  select count(*) into n from public.pwe_contract_signatures where contract_id = k.id;
  if n = 2 then
    select * into w from public.pwe_weddings where id = wid;
    update public.pwe_weddings set contract_signed_on = (now() at time zone coalesce(w.time_zone, 'America/Asuncion'))::date where id = wid;
  end if;
  perform public.pwe_log(wid, 'contract.accepted', p_slot::text);
  return n;
end $$;

-- Notas de la pareja sobre partes del contrato (y la respuesta de Ceci).
create table if not exists public.pwe_contract_notes (
  id          uuid primary key default gen_random_uuid(),
  wedding_id  uuid not null references public.pwe_weddings(id) on delete cascade,
  author_id   uuid not null default auth.uid() references auth.users(id),
  quote       text check (char_length(quote) <= 600),
  body        text not null check (char_length(trim(body)) between 1 and 1500),
  reply       text check (char_length(reply) <= 1500),
  resolved_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists pwe_contract_notes_w on public.pwe_contract_notes(wedding_id, created_at);
alter table public.pwe_contract_notes enable row level security;
drop policy if exists pwe_cnotes_read on public.pwe_contract_notes;
create policy pwe_cnotes_read on public.pwe_contract_notes for select to authenticated using (public.pwe_is_member(wedding_id) or public.pwe_is_admin());
drop policy if exists pwe_cnotes_insert on public.pwe_contract_notes;
create policy pwe_cnotes_insert on public.pwe_contract_notes for insert to authenticated
  with check (author_id = auth.uid() and reply is null and resolved_at is null and public.pwe_is_member(wedding_id)
              and (select contract_sent_at from public.pwe_weddings where id = wedding_id) is not null);
drop policy if exists pwe_cnotes_admin on public.pwe_contract_notes;
create policy pwe_cnotes_admin on public.pwe_contract_notes for update to authenticated using (public.pwe_is_admin()) with check (public.pwe_is_admin());
drop policy if exists pwe_cnotes_delete on public.pwe_contract_notes;
create policy pwe_cnotes_delete on public.pwe_contract_notes for delete to authenticated
  using (public.pwe_is_admin() or (author_id = auth.uid() and resolved_at is null and reply is null));
grant select, insert, update, delete on public.pwe_contract_notes to authenticated;
