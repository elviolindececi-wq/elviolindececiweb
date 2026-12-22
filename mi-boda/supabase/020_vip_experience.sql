-- 020 · Novias VIP: experiencia exclusiva
-- Contrato firmado, nota de Ceci en el inicio, número de novia de la temporada
-- y portada que también puede subir la pareja.

alter table public.pwe_weddings
  add column if not exists contract_signed_on date,
  add column if not exists ceci_note text check (char_length(ceci_note) <= 1000),
  add column if not exists vip_number int check (vip_number between 1 and 999);

-- Número de novia de la temporada: el que fije Ceci o, si no, el orden de reserva
-- entre las bodas con Ceci del mismo año (sin contar las canceladas).
create or replace function public.pwe_vip_number(wid uuid) returns int
language plpgsql stable security definer set search_path = public as $$
declare w public.pwe_weddings; n int;
begin
  if not (public.pwe_is_member(wid) or public.pwe_is_admin()) then return null; end if;
  select * into w from public.pwe_weddings where id = wid;
  if not found or w.violinist = 'equipo' then return null; end if;
  if w.vip_number is not null then return w.vip_number; end if;
  select count(*) into n from public.pwe_weddings x
   where x.violinist <> 'equipo' and x.status <> 'cancelled'
     and extract(year from x.wedding_at at time zone x.time_zone) = extract(year from w.wedding_at at time zone w.time_zone)
     and (x.created_at, x.id) <= (w.created_at, w.id);
  return n;
end $$;
revoke all on function public.pwe_vip_number(uuid) from public;
grant execute on function public.pwe_vip_number(uuid) to authenticated;

-- La pareja puede subir su propia foto de portada (carpeta {wedding_id}/cover/).
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    execute 'drop policy if exists pwe_files_member_cover on storage.objects';
    execute $p$create policy pwe_files_member_cover on storage.objects for insert to authenticated
      with check (bucket_id = 'pwe-private' and (storage.foldername(name))[2] = 'cover'
                  and public.pwe_is_member(((storage.foldername(name))[1])::uuid))$p$;
  end if;
end $$;

create or replace function public.pwe_set_cover(wid uuid, p_path text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.pwe_is_member(wid) or public.pwe_is_admin()) then
    raise exception 'Sin acceso.' using errcode = '42501';
  end if;
  if p_path is not null and (p_path not like wid::text || '/cover/%' or char_length(p_path) > 300 or position('..' in p_path) > 0) then
    raise exception 'Ruta de portada inválida.' using errcode = '22023';
  end if;
  update public.pwe_weddings set cover_path = p_path where id = wid;
end $$;
revoke all on function public.pwe_set_cover(uuid, text) from public;
grant execute on function public.pwe_set_cover(uuid, text) to authenticated;
