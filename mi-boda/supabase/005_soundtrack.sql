-- =====================================================================
-- Nuestra banda sonora: planificación musical colaborativa por momento.
-- La pareja propone canciones, links y comentarios; Ceci propone
-- alternativas, deja observaciones, elige y aprueba.
-- Estados: pending (Pendiente) → proposed (Propuesto) → review (En revisión) → approved (Aprobado)
-- =====================================================================

create table if not exists public.pwe_moments (
  id          uuid primary key default gen_random_uuid(),
  wedding_id  uuid not null references public.pwe_weddings(id) on delete cascade,
  key         text not null check (char_length(key) <= 60),
  label       text not null check (char_length(label) between 1 and 80),
  optional    boolean not null default false,       -- propuesta opcional (no contratada)
  status      text not null default 'pending' check (status in ('pending','proposed','review','approved')),
  ceci_note   text check (char_length(ceci_note) <= 2000),
  sort        integer not null default 0,
  approved_at timestamptz,
  approved_by uuid references auth.users(id),
  created_at  timestamptz not null default now(),
  unique (wedding_id, key)
);

create table if not exists public.pwe_songs (
  id          uuid primary key default gen_random_uuid(),
  moment_id   uuid not null references public.pwe_moments(id) on delete cascade,
  wedding_id  uuid not null references public.pwe_weddings(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 160),
  artist      text check (char_length(artist) <= 120),
  link        text check (link is null or (char_length(link) <= 500 and link ~* '^https?://')),
  note        text check (char_length(note) <= 500),
  by_admin    boolean not null default false,
  is_choice   boolean not null default false,
  proposed_by uuid references auth.users(id),
  created_at  timestamptz not null default now()
);
create index if not exists pwe_songs_moment_idx on public.pwe_songs(moment_id);

create table if not exists public.pwe_comments (
  id         uuid primary key default gen_random_uuid(),
  moment_id  uuid not null references public.pwe_moments(id) on delete cascade,
  wedding_id uuid not null references public.pwe_weddings(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 1000),
  by_admin   boolean not null default false,
  author     uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists pwe_comments_moment_idx on public.pwe_comments(moment_id);

-- ---------- Reglas del servidor ----------------------------------------

-- Canciones: autor, rol y boda los fija el servidor. La pareja no elige la versión final
-- ni toca canciones de un momento aprobado; al proponer, el momento pasa a "Propuesto".
create or replace function public.pwe_song_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare m public.pwe_moments; adm boolean := public.pwe_is_admin();
begin
  select * into m from public.pwe_moments where id = coalesce(new.moment_id, old.moment_id);
  if not adm then
    if m.status = 'approved' then raise exception 'Este momento ya está aprobado por Ceci.' using errcode = '42501'; end if;
    if tg_op = 'DELETE' then
      if old.proposed_by is distinct from auth.uid() or old.by_admin then raise exception 'Solo podés quitar canciones que propusiste.' using errcode = '42501'; end if;
      return old;
    end if;
    if tg_op = 'UPDATE' and (old.proposed_by is distinct from auth.uid() or old.by_admin) then
      raise exception 'Solo podés editar canciones que propusiste.' using errcode = '42501';
    end if;
    if tg_op = 'INSERT' then new.is_choice := false; else new.is_choice := old.is_choice; end if;  -- la pareja nunca marca la elegida
  end if;
  if tg_op = 'DELETE' then return old; end if;
  new.wedding_id := m.wedding_id;
  if tg_op = 'INSERT' then
    new.proposed_by := auth.uid();
    new.by_admin := adm;
    if not adm and m.status = 'pending' then
      update public.pwe_moments set status = 'proposed' where id = m.id;
    end if;
  else
    new.proposed_by := old.proposed_by; new.by_admin := old.by_admin; new.created_at := old.created_at;
  end if;
  return new;
end $$;
drop trigger if exists pwe_song_guard on public.pwe_songs;
create trigger pwe_song_guard before insert or update or delete on public.pwe_songs
  for each row execute function public.pwe_song_guard();

create or replace function public.pwe_comment_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.wedding_id := (select wedding_id from public.pwe_moments where id = new.moment_id);
  new.author := auth.uid();
  new.by_admin := public.pwe_is_admin();
  new.created_at := now();
  return new;
end $$;
drop trigger if exists pwe_comment_guard on public.pwe_comments;
create trigger pwe_comment_guard before insert on public.pwe_comments
  for each row execute function public.pwe_comment_guard();

alter table public.pwe_moments  enable row level security;
alter table public.pwe_songs    enable row level security;
alter table public.pwe_comments enable row level security;

drop policy if exists pwe_moments_read on public.pwe_moments;
create policy pwe_moments_read on public.pwe_moments for select to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_moments_admin on public.pwe_moments;
create policy pwe_moments_admin on public.pwe_moments for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());

drop policy if exists pwe_songs_read on public.pwe_songs;
create policy pwe_songs_read on public.pwe_songs for select to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_songs_insert on public.pwe_songs;
create policy pwe_songs_insert on public.pwe_songs for insert to authenticated
  with check (public.pwe_is_admin() or public.pwe_is_member((select wedding_id from public.pwe_moments where id = moment_id)));
drop policy if exists pwe_songs_update on public.pwe_songs;
create policy pwe_songs_update on public.pwe_songs for update to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id))
  with check (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_songs_delete on public.pwe_songs;
create policy pwe_songs_delete on public.pwe_songs for delete to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id));

drop policy if exists pwe_comments_read on public.pwe_comments;
create policy pwe_comments_read on public.pwe_comments for select to authenticated
  using (public.pwe_is_admin() or public.pwe_is_member(wedding_id));
drop policy if exists pwe_comments_insert on public.pwe_comments;
create policy pwe_comments_insert on public.pwe_comments for insert to authenticated
  with check (public.pwe_is_admin() or public.pwe_is_member((select wedding_id from public.pwe_moments where id = moment_id)));
drop policy if exists pwe_comments_admin_delete on public.pwe_comments;
create policy pwe_comments_admin_delete on public.pwe_comments for delete to authenticated
  using (public.pwe_is_admin());

grant select, insert, update, delete on public.pwe_moments, public.pwe_songs, public.pwe_comments to authenticated;
revoke all on public.pwe_moments, public.pwe_songs, public.pwe_comments from anon;

-- ---------- Momentos según servicios contratados ------------------------
create or replace function public.pwe_generate_moments(wid uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare w public.pwe_weddings; n integer;
begin
  if not public.pwe_is_admin() then raise exception 'Solo administración.' using errcode = '42501'; end if;
  select * into w from public.pwe_weddings where id = wid;
  if not found then raise exception 'Boda inexistente.'; end if;
  insert into public.pwe_moments(wedding_id, key, label, sort)
  select wid, c.key, c.label, c.sort
  from (values
    ('previa',            'Previa',                                 10, array['previa']),
    ('entrada_padres',    'Entrada de padres',                      20, array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_padrinos',  'Entrada de padrinos',                    30, array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_novio',     'Entrada del novio',                      40, array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_damas',     'Entrada de damas',                       50, array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_ninos',     'Entrada de niños o floristas',           60, array['ceremonia_religiosa','ceremonia_civil']),
    ('entrada_novia',     'Entrada de la novia',                    70, array['ceremonia_religiosa','ceremonia_civil']),
    ('ceremonia_religiosa','Intervenciones de la ceremonia religiosa',80, array['ceremonia_religiosa']),
    ('ceremonia_civil',   'Ceremonia civil',                        90, array['ceremonia_civil']),
    ('salida_novios',     'Salida de los novios',                  100, array['ceremonia_religiosa','ceremonia_civil']),
    ('cocktail',          'Cocktail',                              110, array['cocktail']),
    ('cena',              'Cena',                                  120, array['cena']),
    ('primer_baile',      'Primer baile',                          130, array['primer_baile']),
    ('momento_wow',       'Momento WOW',                           140, array['momento_wow'])
  ) c(key, label, sort, services)
  where c.services && w.services
  on conflict (wedding_id, key) do nothing;
  get diagnostics n = row_count;
  perform public.pwe_log(wid, 'moments.generate', n::text);
  return n;
end $$;

-- La pareja pide revisión; Ceci cambia cualquier estado y aprueba.
create or replace function public.pwe_set_moment_status(moment uuid, new_status text) returns void
language plpgsql security definer set search_path = public as $$
declare m public.pwe_moments;
begin
  select * into m from public.pwe_moments where id = moment;
  if not found then raise exception 'Momento inexistente.'; end if;
  if new_status not in ('pending','proposed','review','approved') then raise exception 'Estado inválido.'; end if;
  if not public.pwe_is_admin() then
    if not public.pwe_is_member(m.wedding_id) then raise exception 'Sin acceso.' using errcode = '42501'; end if;
    if new_status <> 'review' or m.status not in ('proposed','pending') then
      raise exception 'Solo Ceci puede aprobar o cambiar este estado.' using errcode = '42501';
    end if;
    if not exists (select 1 from public.pwe_songs where moment_id = moment) then
      raise exception 'Sumá al menos una canción antes de pedir la revisión.';
    end if;
  end if;
  update public.pwe_moments
     set status = new_status,
         approved_at = case when new_status = 'approved' then now() else null end,
         approved_by = case when new_status = 'approved' then auth.uid() else null end
   where id = moment;
  perform public.pwe_log(m.wedding_id, 'moment.' || new_status, m.key);
end $$;

revoke execute on function public.pwe_generate_moments(uuid), public.pwe_set_moment_status(uuid, text) from public, anon;
grant execute on function public.pwe_generate_moments(uuid), public.pwe_set_moment_status(uuid, text) to authenticated;

-- Momentos para las bodas que ya existen.
insert into public.pwe_moments(wedding_id, key, label, sort)
select w.id, c.key, c.label, c.sort
from public.pwe_weddings w
cross join (values
  ('previa','Previa',10,array['previa']),('entrada_padres','Entrada de padres',20,array['ceremonia_religiosa','ceremonia_civil']),
  ('entrada_padrinos','Entrada de padrinos',30,array['ceremonia_religiosa','ceremonia_civil']),('entrada_novio','Entrada del novio',40,array['ceremonia_religiosa','ceremonia_civil']),
  ('entrada_damas','Entrada de damas',50,array['ceremonia_religiosa','ceremonia_civil']),('entrada_ninos','Entrada de niños o floristas',60,array['ceremonia_religiosa','ceremonia_civil']),
  ('entrada_novia','Entrada de la novia',70,array['ceremonia_religiosa','ceremonia_civil']),('ceremonia_religiosa','Intervenciones de la ceremonia religiosa',80,array['ceremonia_religiosa']),
  ('ceremonia_civil','Ceremonia civil',90,array['ceremonia_civil']),('salida_novios','Salida de los novios',100,array['ceremonia_religiosa','ceremonia_civil']),
  ('cocktail','Cocktail',110,array['cocktail']),('cena','Cena',120,array['cena']),('primer_baile','Primer baile',130,array['primer_baile']),('momento_wow','Momento WOW',140,array['momento_wow'])
) c(key, label, sort, services)
where c.services && w.services
on conflict (wedding_id, key) do nothing;
