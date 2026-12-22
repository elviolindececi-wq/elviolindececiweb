-- 025 · Contrato firmado por los dos novios, con todos los campos editables por Ceci.
-- · Cada campo se completa con la ficha de la boda y Ceci puede cambiarlo (contract_overrides).
-- · Ceci puede editar el texto solo para una boda (contract_text) o el modelo general.
-- · El texto queda fijo con la primera aceptación; la segunda acepta exactamente el mismo texto.

alter table public.pwe_weddings
  add column if not exists contract_overrides jsonb not null default '{}'::jsonb,
  add column if not exists contract_text text check (char_length(contract_text) <= 40000);

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'pwe_contracts' and column_name = 'signer_name') then
    if (select count(*) from public.pwe_contracts) = 0 then drop table public.pwe_contracts;
    else alter table public.pwe_contracts rename to pwe_contracts_v1; end if;
  end if;
end $$;

create table if not exists public.pwe_contracts (
  id            uuid primary key default gen_random_uuid(),
  wedding_id    uuid not null unique references public.pwe_weddings(id) on delete cascade,
  signer1_name  text not null check (char_length(signer1_name) between 3 and 120),
  signer1_ci    text not null check (char_length(signer1_ci) between 3 and 20),
  signer2_name  text not null check (char_length(signer2_name) between 3 and 120),
  signer2_ci    text not null check (char_length(signer2_ci) between 3 and 20),
  body          text not null,
  body_sha256   text not null,
  created_at    timestamptz not null default now()
);
create table if not exists public.pwe_contract_signatures (
  id            uuid primary key default gen_random_uuid(),
  contract_id   uuid not null references public.pwe_contracts(id) on delete cascade,
  slot          int not null check (slot in (1, 2)),
  accepted_by   uuid not null references auth.users(id),
  accepted_email text,
  ip            text,
  user_agent    text check (char_length(user_agent) <= 400),
  accepted_at   timestamptz not null default now(),
  unique (contract_id, slot)
);
alter table public.pwe_contracts enable row level security;
alter table public.pwe_contract_signatures enable row level security;
drop policy if exists pwe_contracts_read on public.pwe_contracts;
create policy pwe_contracts_read on public.pwe_contracts for select to authenticated using (public.pwe_is_member(wedding_id) or public.pwe_is_admin());
drop policy if exists pwe_contracts_admin_delete on public.pwe_contracts;
create policy pwe_contracts_admin_delete on public.pwe_contracts for delete to authenticated using (public.pwe_is_admin());
drop policy if exists pwe_signatures_read on public.pwe_contract_signatures;
create policy pwe_signatures_read on public.pwe_contract_signatures for select to authenticated
  using (exists (select 1 from public.pwe_contracts c where c.id = contract_id and (public.pwe_is_member(c.wedding_id) or public.pwe_is_admin())));
grant select, delete on public.pwe_contracts to authenticated;
grant select on public.pwe_contract_signatures to authenticated;

-- El modelo general pasa a nombrar a los dos contratantes (se respeta lo que Ceci ya haya editado).
update public.pwe_settings
   set value = to_jsonb(replace(value #>> '{}',
     'y por otra parte {contratante}, con cédula de identidad N.º {ci}, a quien en adelante se podrá denominar "EL CONTRATANTE", quienes convienen',
     'y por otra parte {contratante_1}, con cédula de identidad N.º {ci_1}, y {contratante_2}, con cédula de identidad N.º {ci_2}, a quienes en adelante y en conjunto se podrá denominar "EL CONTRATANTE", quienes convienen')),
       updated_at = now()
 where key = 'contract_template' and position('{contratante}' in value #>> '{}') > 0;
update public.pwe_settings
   set value = to_jsonb(replace(value #>> '{}', 'La aceptación expresa de EL CONTRATANTE en la plataforma', 'La aceptación expresa de cada una de las personas que integran EL CONTRATANTE en la plataforma'))
 where key = 'contract_template';

drop function if exists public.pwe_contract_render(uuid, text, text, timestamptz);
drop function if exists public.pwe_contract_preview(uuid, text, text);
drop function if exists public.pwe_accept_contract(uuid, text, text, text, text);

-- Campos del contrato: lo que dice la ficha, salvo que Ceci lo haya cambiado.
create or replace function public.pwe_contract_fields(wid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare w public.pwe_weddings; tz text; loc timestamp; dep numeric; o jsonb;
  dias text[] := array['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  meses text[] := array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
begin
  if not (public.pwe_is_member(wid) or public.pwe_is_admin()) then raise exception 'Sin acceso.' using errcode = '42501'; end if;
  select * into w from public.pwe_weddings where id = wid;
  tz := coalesce(w.time_zone, 'America/Asuncion'); loc := w.wedding_at at time zone tz;
  dep := coalesce(w.contract_deposit, round(coalesce(w.total_fee, 0) / 2));
  o := coalesce(w.contract_overrides, '{}'::jsonb);
  return jsonb_build_object(
    'evento',       coalesce(nullif(o->>'evento', ''), 'boda de ' || w.partner1 || ' y ' || w.partner2),
    'detalle',      coalesce(nullif(o->>'detalle', ''), nullif(w.contract_detail, ''), nullif(w.package_name, ''), 'según la propuesta aceptada'),
    'minutos',      coalesce(nullif(o->>'minutos', ''), w.contract_minutes::text),
    'fecha_evento', coalesce(nullif(o->>'fecha_evento', ''), dias[extract(dow from loc)::int + 1] || ' ' || extract(day from loc)::int || ' de ' || meses[extract(month from loc)::int] || ' de ' || extract(year from loc)::int),
    'hora',         coalesce(nullif(o->>'hora', ''), to_char(loc, 'HH24:MI')),
    'lugar',        coalesce(nullif(o->>'lugar', ''), nullif(w.venue, '')),
    'ciudad',       coalesce(nullif(o->>'ciudad', ''), nullif(w.city, ''), 'Asunción'),
    'monto',        coalesce(nullif(o->>'monto', ''), case when coalesce(w.total_fee, 0) > 0 then public.pwe_fmt_gs(w.total_fee) end),
    'monto_letras', coalesce(nullif(o->>'monto_letras', ''),
                      case when nullif(regexp_replace(coalesce(o->>'monto', ''), '\D', '', 'g'), '') is not null then public.pwe_num_letras(regexp_replace(o->>'monto', '\D', '', 'g')::bigint)
                           when coalesce(w.total_fee, 0) > 0 then public.pwe_num_letras(w.total_fee::bigint) end),
    'sena',         coalesce(nullif(o->>'sena', ''), case when dep > 0 then public.pwe_fmt_gs(dep) end),
    'sena_letras',  coalesce(nullif(o->>'sena_letras', ''),
                      case when nullif(regexp_replace(coalesce(o->>'sena', ''), '\D', '', 'g'), '') is not null then public.pwe_num_letras(regexp_replace(o->>'sena', '\D', '', 'g')::bigint)
                           when dep > 0 then public.pwe_num_letras(dep::bigint) end),
    'contratante_1', coalesce(nullif(o->>'contratante_1', ''), w.partner1),
    'contratante_2', coalesce(nullif(o->>'contratante_2', ''), w.partner2)
  );
end $$;
revoke all on function public.pwe_contract_fields(uuid) from public, anon;
grant execute on function public.pwe_contract_fields(uuid) to authenticated;

create or replace function public.pwe_contract_render(wid uuid, n1 text, c1 text, n2 text, c2 text, p_at timestamptz, out body text, out missing text[])
language plpgsql stable security definer set search_path = public as $$
declare w public.pwe_weddings; tpl text; f jsonb; acc timestamp; k text;
  meses text[] := array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  blank text := '____________________';
begin
  select * into w from public.pwe_weddings where id = wid;
  tpl := coalesce(nullif(w.contract_text, ''), (select value #>> '{}' from public.pwe_settings where key = 'contract_template'));
  f := public.pwe_contract_fields(wid);
  acc := p_at at time zone coalesce(w.time_zone, 'America/Asuncion');
  missing := array[]::text[];
  if f->>'monto' is null then missing := missing || 'el monto total'::text; end if;
  if f->>'minutos' is null then missing := missing || 'la duración de la presentación'::text; end if;
  if f->>'lugar' is null then missing := missing || 'el lugar del evento'::text; end if;
  if position('[CÉDULA DE CECI]' in coalesce(tpl, '')) > 0 then missing := missing || 'la cédula de Ceci en el texto del contrato'::text; end if;
  body := tpl;
  body := replace(body, '{fecha_aceptacion}', extract(day from acc)::int || ' días del mes de ' || meses[extract(month from acc)::int] || ' de ' || extract(year from acc)::int);
  body := replace(body, '{contratante_1}', coalesce(nullif(trim(n1), ''), blank));
  body := replace(body, '{ci_1}', coalesce(nullif(trim(c1), ''), blank));
  body := replace(body, '{contratante_2}', coalesce(nullif(trim(n2), ''), blank));
  body := replace(body, '{ci_2}', coalesce(nullif(trim(c2), ''), blank));
  body := replace(body, '{contratante}', coalesce(nullif(trim(n1), ''), blank) || ' y ' || coalesce(nullif(trim(n2), ''), blank));
  body := replace(body, '{ci}', coalesce(nullif(trim(c1), ''), blank) || ' y ' || coalesce(nullif(trim(c2), ''), blank));
  foreach k in array array['evento','detalle','minutos','fecha_evento','hora','lugar','ciudad','monto','monto_letras','sena','sena_letras'] loop
    body := replace(body, '{' || k || '}', coalesce(f->>k, blank));
  end loop;
end $$;
revoke all on function public.pwe_contract_render(uuid, text, text, text, text, timestamptz) from public, anon, authenticated;

create or replace function public.pwe_contract_preview(wid uuid, n1 text default '', c1 text default '', n2 text default '', c2 text default '') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r record; k public.pwe_contracts;
begin
  if not (public.pwe_is_member(wid) or public.pwe_is_admin()) then raise exception 'Sin acceso.' using errcode = '42501'; end if;
  select * into k from public.pwe_contracts where wedding_id = wid;
  if found then return jsonb_build_object('body', k.body, 'hash', k.body_sha256, 'missing', '[]'::jsonb, 'fixed', true, 'fields', public.pwe_contract_fields(wid)); end if;
  select * into r from public.pwe_contract_render(wid, n1, c1, n2, c2, now());
  return jsonb_build_object('body', r.body, 'hash', encode(sha256(convert_to(r.body, 'UTF8')), 'hex'), 'missing', to_jsonb(r.missing), 'fixed', false, 'fields', public.pwe_contract_fields(wid));
end $$;
revoke all on function public.pwe_contract_preview(uuid, text, text, text, text) from public, anon;
grant execute on function public.pwe_contract_preview(uuid, text, text, text, text) to authenticated;

-- Acepta una de las dos firmas (slot 1 o 2). La primera fija el texto; la segunda acepta el mismo.
create or replace function public.pwe_accept_contract(wid uuid, p_slot int, n1 text, c1 text, n2 text, c2 text, p_hash text, p_ua text default null) returns int
language plpgsql security definer set search_path = public as $$
declare r record; h text; k public.pwe_contracts; w public.pwe_weddings; hdr json; ip text; n int;
begin
  if not public.pwe_is_member(wid) then raise exception 'Solo la pareja puede aceptar su contrato.' using errcode = '42501'; end if;
  if p_slot not in (1, 2) then raise exception 'Firma inválida.' using errcode = '22023'; end if;
  select * into k from public.pwe_contracts where wedding_id = wid for update;
  if not found then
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
revoke all on function public.pwe_accept_contract(uuid, int, text, text, text, text, text, text) from public, anon;
grant execute on function public.pwe_accept_contract(uuid, int, text, text, text, text, text, text) to authenticated;
