-- 024 · Contrato digital: la pareja lo acepta en Novias VIP ("Leí y acepto") y queda la evidencia.
-- El texto modelo lo edita Ceci (pwe_settings.contract_template); el servidor lo completa con los datos de la boda,
-- así lo que se ve, lo que se acepta y lo que se guarda es exactamente lo mismo (huella SHA-256).

alter table public.pwe_weddings
  add column if not exists contract_minutes int check (contract_minutes between 1 and 1440),
  add column if not exists contract_detail text check (char_length(contract_detail) <= 600),
  add column if not exists contract_deposit numeric(14,0) check (contract_deposit >= 0);

create table if not exists public.pwe_contracts (
  id            uuid primary key default gen_random_uuid(),
  wedding_id    uuid not null references public.pwe_weddings(id) on delete cascade,
  accepted_by   uuid not null references auth.users(id),
  accepted_email text,
  signer_name   text not null check (char_length(signer_name) between 3 and 120),
  signer_ci     text not null check (char_length(signer_ci) between 3 and 20),
  body          text not null,
  body_sha256   text not null,
  ip            text,
  user_agent    text check (char_length(user_agent) <= 400),
  accepted_at   timestamptz not null default now()
);
create unique index if not exists pwe_contracts_one_per_wedding on public.pwe_contracts(wedding_id);
alter table public.pwe_contracts enable row level security;
drop policy if exists pwe_contracts_read on public.pwe_contracts;
create policy pwe_contracts_read on public.pwe_contracts for select to authenticated
  using (public.pwe_is_member(wedding_id) or public.pwe_is_admin());
drop policy if exists pwe_contracts_admin_delete on public.pwe_contracts;
create policy pwe_contracts_admin_delete on public.pwe_contracts for delete to authenticated using (public.pwe_is_admin());
grant select, delete on public.pwe_contracts to authenticated;

-- Números en letras (guaraníes): 1.500.000 → "un millón quinientos mil".
create or replace function public.pwe_num_letras(n bigint) returns text
language plpgsql immutable as $$
declare
  m bigint; k bigint; r bigint; out text := '';
begin
  if n is null then return ''; end if;
  if n = 0 then return 'cero'; end if;
  m := n / 1000000; k := (n / 1000) % 1000; r := n % 1000;
  if m > 0 then
    out := case when m = 1 then 'un millón' else regexp_replace(regexp_replace(public.pwe_num_letras_999(m::int), 'veintiuno$', 'veintiún'), 'uno$', 'un') || ' millones' end;
  end if;
  if k > 0 then
    out := out || ' ' || case when k = 1 then 'mil' else regexp_replace(regexp_replace(public.pwe_num_letras_999(k::int), 'veintiuno$', 'veintiún'), 'uno$', 'un') || ' mil' end;
  end if;
  if r > 0 then out := out || ' ' || public.pwe_num_letras_999(r::int); end if;
  return trim(out);
end $$;

create or replace function public.pwe_num_letras_999(n int) returns text
language plpgsql immutable as $$
declare
  u text[] := array['uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
  d text[] := array['','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'];
  c text[] := array['ciento','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos'];
  h int := n / 100; t int := n % 100; out text := '';
begin
  if n = 0 then return ''; end if;
  if n = 100 then return 'cien'; end if;
  if h > 0 then out := c[h]; end if;
  if t > 0 then
    out := out || case when out = '' then '' else ' ' end ||
      case when t < 30 then u[t] else d[t / 10] || case when t % 10 > 0 then ' y ' || u[t % 10] else '' end end;
  end if;
  return out;
end $$;

create or replace function public.pwe_fmt_gs(n numeric) returns text
language sql immutable as $$ select replace(to_char(coalesce(n,0), 'FM999G999G999G999'), ',', '.') $$;

-- Texto modelo (Ceci lo edita desde el panel). Marcadores entre llaves.
insert into public.pwe_settings(key, value) values ('contract_template', to_jsonb($t$CONTRATO DE PRESTACIÓN DE SERVICIOS ARTÍSTICOS

En la ciudad de Asunción, a {fecha_aceptacion}, se reúnen por una parte la señorita Cecilia Lezcano Contrera, con cédula de identidad N.º [CÉDULA DE CECI], domiciliada en la ciudad de Asunción, violinista paraguaya, a quien en adelante y para efectos de este contrato se podrá llamar "EL ARTISTA", y por otra parte {contratante}, con cédula de identidad N.º {ci}, a quien en adelante se podrá denominar "EL CONTRATANTE", quienes convienen libre y voluntariamente en celebrar el presente contrato de Prestación de Servicios Artísticos, de acuerdo con las siguientes cláusulas:

PRIMERA. OBJETO DEL CONTRATO
EL CONTRATANTE contrata a EL ARTISTA para efectuar una presentación de aproximadamente {minutos} minutos, dentro del evento: {evento}. Para los fines y efectos de este contrato, al objeto del contrato se lo podrá denominar en lo sucesivo "LA PRESENTACIÓN".
Detalle: {detalle}

SEGUNDA. LUGAR Y FECHA
LA PRESENTACIÓN se llevará a cabo el día {fecha_evento}, a las {hora} horas, en {lugar}, en la ciudad de {ciudad}, República del Paraguay.

TERCERA. OBLIGACIONES DEL ARTISTA
EL ARTISTA se compromete a presentarse en LA PRESENTACIÓN con su repertorio, y a enviar a EL CONTRATANTE el repertorio que ejecutará con al menos 30 días de anticipación.

CUARTA. PAGO
El valor de la prestación de EL ARTISTA es de Gs. {monto} (guaraníes {monto_letras}), impuestos incluidos.
Forma de pago: para el agendamiento de la fecha se debe proceder a la aceptación del presente contrato y a la entrega de una seña de Gs. {sena} (guaraníes {sena_letras}). El monto restante deberá abonarse 48 horas antes del evento.

QUINTA. PRESENTACIÓN
EL ARTISTA deberá estar presente en el lugar del evento 30 minutos antes de la presentación. Si EL ARTISTA no llega a tiempo a su presentación, se aplicará la siguiente penalidad: devolver la seña abonada antes de la presentación.

SEXTA. SONIDO E ILUMINACIÓN
EL ARTISTA utilizará sus propios equipos de sonido (sistema de sonido, tarjetas de sonido y consolas), que serán proporcionados por EL ARTISTA con la debida anticipación según su rider técnico, para garantizar la correcta realización del espectáculo.

SÉPTIMA. PRUEBA DE SONIDO
EL ARTISTA contará con una prueba de sonido el mismo día de la presentación, 20 minutos antes, para un line check y ajuste del monitoreo.

OCTAVA. SUSPENSIÓN DEL EVENTO
a) Si EL CONTRATANTE suspende la presentación sin causa de fuerza mayor, deberá notificarlo con al menos 15 días de anticipación. En este caso, EL ARTISTA no estará obligado a devolver los anticipos recibidos, ya que los mismos corresponden a la reserva de la fecha y a la compensación por otros compromisos rechazados.
b) Si EL ARTISTA suspende la presentación sin causa de fuerza mayor, deberá devolver los anticipos recibidos a EL CONTRATANTE.
c) Si EL CONTRATANTE decide prescindir de los servicios de EL ARTISTA para contratar a otro proveedor de musicalización, ello se considerará cancelación unilateral del contrato y no generará obligación de devolución del anticipo recibido.

NOVENA. FUERZA MAYOR Y CASO FORTUITO
a) Si la suspensión se debe a fuerza mayor (catástrofes naturales, accidentes personales, enfermedades, decretos de emergencia u otras circunstancias ajenas a las partes), ninguna de ellas podrá reclamar indemnización ni iniciar acciones legales.
b) En tales casos, ambas partes podrán acordar una reprogramación de la presentación en una fecha futura disponible.

DÉCIMA. CLÁUSULAS ADICIONALES
1) EL ARTISTA podrá esperar un máximo de 20 minutos de atraso con respecto al horario pactado. En caso de que el evento comience con retraso, se aplicará un cargo adicional de Gs. 300.000 por cada 20 minutos de espera. No obstante, si EL ARTISTA tiene otro compromiso previamente agendado, deberá retirarse una vez cumplido el tiempo del servicio, sin que ello genere obligación de reembolso ni responsabilidad alguna por el tiempo no utilizado.
2) Las partes declaran no tener ninguna relación laboral entre sí.
3) Las partes acuerdan celebrar el presente contrato por medios electrónicos, conforme a la Ley N.º 6822/2021 y a la Ley N.º 4868/2013. La aceptación expresa de EL CONTRATANTE en la plataforma privada de El Violín de Ceci, identificado con su cuenta personal, su nombre completo y su número de cédula, tiene el mismo valor que su firma manuscrita. Ambas partes conservan una copia electrónica del contrato aceptado.
4) Las partes aceptan y ratifican todas y cada una de las estipulaciones de las cláusulas precedentes.$t$::text))
on conflict (key) do nothing;

-- Arma el texto del contrato de una boda (uso interno).
create or replace function public.pwe_contract_render(wid uuid, p_name text, p_ci text, p_at timestamptz, out body text, out missing text[])
language plpgsql stable security definer set search_path = public as $$
declare w public.pwe_weddings; tpl text; tz text; dep numeric; loc timestamp; acc timestamp;
  dias text[] := array['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  meses text[] := array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  blank text := '____________________';
begin
  select * into w from public.pwe_weddings where id = wid;
  select value #>> '{}' into tpl from public.pwe_settings where key = 'contract_template';
  tz := coalesce(w.time_zone, 'America/Asuncion');
  loc := w.wedding_at at time zone tz; acc := p_at at time zone tz;
  dep := coalesce(w.contract_deposit, round(coalesce(w.total_fee, 0) / 2));
  missing := array[]::text[];
  if w.total_fee is null or w.total_fee <= 0 then missing := missing || 'el monto total'::text; end if;
  if w.contract_minutes is null then missing := missing || 'la duración de la presentación'::text; end if;
  if coalesce(w.venue, '') = '' then missing := missing || 'el lugar del evento'::text; end if;
  if position('[CÉDULA DE CECI]' in coalesce(tpl, '')) > 0 then missing := missing || 'la cédula de Ceci en el texto modelo'::text; end if;
  body := tpl;
  body := replace(body, '{fecha_aceptacion}', extract(day from acc)::int || ' días del mes de ' || meses[extract(month from acc)::int] || ' de ' || extract(year from acc)::int);
  body := replace(body, '{contratante}', coalesce(nullif(trim(p_name), ''), blank));
  body := replace(body, '{ci}', coalesce(nullif(trim(p_ci), ''), blank));
  body := replace(body, '{minutos}', coalesce(w.contract_minutes::text, blank));
  body := replace(body, '{evento}', 'boda de ' || w.partner1 || ' y ' || w.partner2);
  body := replace(body, '{detalle}', coalesce(nullif(w.contract_detail, ''), nullif(w.package_name, ''), 'según la propuesta aceptada'));
  body := replace(body, '{fecha_evento}', dias[extract(dow from loc)::int + 1] || ' ' || extract(day from loc)::int || ' de ' || meses[extract(month from loc)::int] || ' de ' || extract(year from loc)::int);
  body := replace(body, '{hora}', to_char(loc, 'HH24:MI'));
  body := replace(body, '{lugar}', coalesce(nullif(w.venue, ''), blank));
  body := replace(body, '{ciudad}', coalesce(nullif(w.city, ''), 'Asunción'));
  body := replace(body, '{monto}', public.pwe_fmt_gs(w.total_fee));
  body := replace(body, '{monto_letras}', public.pwe_num_letras(coalesce(w.total_fee, 0)::bigint));
  body := replace(body, '{sena}', public.pwe_fmt_gs(dep));
  body := replace(body, '{sena_letras}', public.pwe_num_letras(dep::bigint));
end $$;
revoke all on function public.pwe_contract_render(uuid, text, text, timestamptz) from public, anon, authenticated;

create or replace function public.pwe_contract_preview(wid uuid, p_name text default '', p_ci text default '') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r record;
begin
  if not (public.pwe_is_member(wid) or public.pwe_is_admin()) then raise exception 'Sin acceso.' using errcode = '42501'; end if;
  select * into r from public.pwe_contract_render(wid, p_name, p_ci, now());
  return jsonb_build_object('body', r.body, 'hash', encode(sha256(convert_to(r.body, 'UTF8')), 'hex'), 'missing', to_jsonb(r.missing));
end $$;
revoke all on function public.pwe_contract_preview(uuid, text, text) from public, anon;
grant execute on function public.pwe_contract_preview(uuid, text, text) to authenticated;

create or replace function public.pwe_accept_contract(wid uuid, p_name text, p_ci text, p_hash text, p_ua text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare r record; h text; id uuid; w public.pwe_weddings; hdr json; ip text;
begin
  if not public.pwe_is_member(wid) then raise exception 'Solo la pareja puede aceptar su contrato.' using errcode = '42501'; end if;
  if exists (select 1 from public.pwe_contracts where wedding_id = wid) then raise exception 'Este contrato ya fue aceptado.' using errcode = '23505'; end if;
  p_name := trim(coalesce(p_name, '')); p_ci := trim(coalesce(p_ci, ''));
  if char_length(p_name) < 5 or p_name !~ ' ' then raise exception 'Escribí tu nombre y apellido completos.' using errcode = '22023'; end if;
  if p_ci !~ '^[0-9][0-9.]{2,14}$' then raise exception 'Revisá el número de cédula (solo números).' using errcode = '22023'; end if;
  select * into r from public.pwe_contract_render(wid, p_name, p_ci, now());
  if array_length(r.missing, 1) > 0 then raise exception 'Falta que Ceci complete %.', array_to_string(r.missing, ', ') using errcode = '22023'; end if;
  h := encode(sha256(convert_to(r.body, 'UTF8')), 'hex');
  if p_hash is distinct from h then raise exception 'El contrato cambió mientras lo leías. Volvé a revisarlo antes de aceptar.' using errcode = '40001'; end if;
  begin hdr := current_setting('request.headers', true)::json; exception when others then hdr := null; end;
  ip := coalesce(split_part(hdr ->> 'x-forwarded-for', ',', 1), hdr ->> 'x-real-ip');
  insert into public.pwe_contracts(wedding_id, accepted_by, accepted_email, signer_name, signer_ci, body, body_sha256, ip, user_agent)
  values (wid, auth.uid(), (select email from public.pwe_members where wedding_id = wid and user_id = auth.uid() limit 1), p_name, p_ci, r.body, h, nullif(trim(ip), ''), left(p_ua, 400))
  returning pwe_contracts.id into id;
  select * into w from public.pwe_weddings where pwe_weddings.id = wid;
  update public.pwe_weddings set contract_signed_on = (now() at time zone coalesce(w.time_zone, 'America/Asuncion'))::date where pwe_weddings.id = wid;
  perform public.pwe_log(wid, 'contract.accepted', p_name);
  return id;
end $$;
revoke all on function public.pwe_accept_contract(uuid, text, text, text, text) from public, anon;
grant execute on function public.pwe_accept_contract(uuid, text, text, text, text) to authenticated;
