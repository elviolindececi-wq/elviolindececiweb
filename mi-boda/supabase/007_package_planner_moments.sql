-- =====================================================================
-- 007 · Paquete con nombre libre, wedding planner en la ficha y
--       momentos musicales sincronizados con los servicios contratados
-- =====================================================================

-- 1) El paquete deja de ser una lista fija: Ceci escribe el nombre que quiera.
alter table public.pwe_weddings drop constraint if exists pwe_weddings_package_check;
alter table public.pwe_weddings alter column package set default 'personalizado';
alter table public.pwe_weddings add constraint pwe_weddings_package_len check (char_length(package) <= 40);
update public.pwe_weddings set package_name = initcap(package) where package_name is null;

-- 2) Wedding planner de la boda (lo carga Ceci o la pareja).
alter table public.pwe_weddings
  add column if not exists planner_name  text check (char_length(planner_name) <= 120),
  add column if not exists planner_phone text check (char_length(planner_phone) <= 40),
  add column if not exists planner_email text check (planner_email is null or (char_length(planner_email) <= 160 and planner_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'));

create or replace function public.pwe_set_planner(wid uuid, p_name text, p_phone text, p_email text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.pwe_is_admin() or public.pwe_is_member(wid)) then raise exception 'Sin acceso.' using errcode = '42501'; end if;
  update public.pwe_weddings
     set planner_name = nullif(trim(p_name), ''), planner_phone = nullif(trim(p_phone), ''), planner_email = nullif(lower(trim(p_email)), '')
   where id = wid;
  perform public.pwe_log(wid, 'planner.update', null);
end $$;
revoke execute on function public.pwe_set_planner(uuid, text, text, text) from public, anon;
grant execute on function public.pwe_set_planner(uuid, text, text, text) to authenticated;

-- 3) Catálogo de momentos y sincronización con los servicios contratados.
create or replace function public.pwe_moment_catalog()
returns table(key text, label text, sort integer, services text[])
language sql immutable as $$
  values
    ('previa','Previa',10,array['previa']),
    ('entrada_padres','Entrada de padres',20,array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_padrinos','Entrada de padrinos',30,array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_novio','Entrada del novio',40,array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_damas','Entrada de damas',50,array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_ninos','Entrada de niños o floristas',60,array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_novia','Entrada de la novia',70,array['ceremonia_religiosa','ceremonia_civil']),
    ('ceremonia_religiosa','Intervenciones de la ceremonia religiosa',80,array['ceremonia_religiosa']),
    ('ceremonia_civil','Ceremonia civil',90,array['ceremonia_civil']),
    ('salida_novios','Salida de los novios',100,array['ceremonia_religiosa','ceremonia_civil']),
    ('cocktail','Cocktail',110,array['cocktail']),
    ('cena','Cena',120,array['cena']),
    ('primer_baile','Primer baile',130,array['primer_baile']),
    ('momento_wow','Momento WOW',140,array['momento_wow'])
$$;

-- Agrega los momentos contratados y quita los que ya no corresponden.
-- Si un momento quitado ya tiene canciones o comentarios, no se borra: queda como
-- "propuesta opcional" para no perder lo que la pareja cargó.
create or replace function public.pwe_generate_moments(wid uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare w public.pwe_weddings; n integer; removed integer; demoted integer;
begin
  if not public.pwe_is_admin() then raise exception 'Solo administración.' using errcode = '42501'; end if;
  select * into w from public.pwe_weddings where id = wid;
  if not found then raise exception 'Boda inexistente.'; end if;

  insert into public.pwe_moments(wedding_id, key, label, sort)
  select wid, c.key, c.label, c.sort from public.pwe_moment_catalog() c
   where c.services && w.services
  on conflict (wedding_id, key) do update set optional = false
    where public.pwe_moments.optional and public.pwe_moments.key = excluded.key;
  get diagnostics n = row_count;

  with gone as (
    select m.id from public.pwe_moments m join public.pwe_moment_catalog() c on c.key = m.key
     where m.wedding_id = wid and not m.optional and not (c.services && w.services)
  )
  delete from public.pwe_moments m using gone
   where m.id = gone.id
     and not exists (select 1 from public.pwe_songs s where s.moment_id = m.id)
     and not exists (select 1 from public.pwe_comments k where k.moment_id = m.id);
  get diagnostics removed = row_count;

  update public.pwe_moments m set optional = true
    from public.pwe_moment_catalog() c
   where c.key = m.key and m.wedding_id = wid and not m.optional and not (c.services && w.services);
  get diagnostics demoted = row_count;

  perform public.pwe_log(wid, 'moments.sync', format('+%s -%s opcional:%s', n, removed, demoted));
  return n;
end $$;
