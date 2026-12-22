-- 022 · Nuevos momentos de la ceremonia religiosa (Aleluya y Comunión) y catálogo de temas de Ceci.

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
    ('aleluya','Aleluya · antes del Evangelio',75,array['ceremonia_religiosa']),
    ('ceremonia_religiosa','Intervenciones de la ceremonia religiosa',80,array['ceremonia_religiosa']),
    ('comunion','Comunión',85,array['ceremonia_religiosa']),
    ('ceremonia_civil','Ceremonia civil',90,array['ceremonia_civil']),
    ('salida_novios','Salida de los novios',100,array['ceremonia_religiosa','ceremonia_civil']),
    ('cocktail','Cocktail',110,array['cocktail']),
    ('cena','Cena',120,array['cena']),
    ('primer_baile','Primer baile',130,array['primer_baile']),
    ('momento_wow','Momento WOW',140,array['momento_wow'])
$$;

-- Las bodas con ceremonia religiosa que ya existen suman los dos momentos nuevos.
insert into public.pwe_moments(wedding_id, key, label, sort)
select w.id, c.key, c.label, c.sort
  from public.pwe_weddings w
  cross join (values ('aleluya','Aleluya · antes del Evangelio',75), ('comunion','Comunión',85)) c(key, label, sort)
 where 'ceremonia_religiosa' = any(w.services)
on conflict (wedding_id, key) do nothing;

-- Catálogo de temas: lo edita Ceci desde el panel; lo leen las parejas y las propuestas.
create table if not exists public.pwe_library (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 160),
  artist      text check (char_length(artist) <= 120),
  moments     text[] not null default '{}',
  audio_url   text check (audio_url is null or (char_length(audio_url) <= 500 and audio_url ~* '^https://')),
  recommended boolean not null default false,
  sort        integer not null default 100,
  created_at  timestamptz not null default now()
);
alter table public.pwe_library enable row level security;
drop policy if exists pwe_library_read on public.pwe_library;
create policy pwe_library_read on public.pwe_library for select to anon, authenticated using (true);
drop policy if exists pwe_library_admin on public.pwe_library;
create policy pwe_library_admin on public.pwe_library for all to authenticated using (public.pwe_is_admin()) with check (public.pwe_is_admin());
grant select on public.pwe_library to anon, authenticated;
grant insert, update, delete on public.pwe_library to authenticated;

insert into public.pwe_library(title, artist, moments, audio_url, recommended, sort)
select * from (values
  ('Canon in D', 'Johann Pachelbel', array['entrada']::text[], 'https://elviolindececi.com/mi-boda/audio/canon-in-d.mp3', true, 10),
  ('A Thousand Years', 'Christina Perri', array['entrada']::text[], 'https://elviolindececi.com/mi-boda/audio/a-thousand-years.mp3', true, 11),
  ('Can''t Help Falling in Love', 'Elvis Presley', array['entrada']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/cant-help-falling-in-love.mp3', false, 12),
  ('Perfect', 'Ed Sheeran', array['entrada','firma']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/perfect.mp3', false, 13),
  ('La vie en rose', 'Édith Piaf', array['entrada']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/la-vie-en-rose.mp3', false, 14),
  ('Memories', 'Maroon 5', array['entrada','firma']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/memories.mp3', false, 15),
  ('Slipping Through My Fingers', 'ABBA', array['entrada','firma']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/slipping-through-my-fingers.mp3', false, 16),
  ('Somewhere Over the Rainbow', 'Israel Kamakawiwoʻole', array['entrada']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/somewhere-over-the-rainbow.mp3', false, 17),
  ('Marcha nupcial', 'Felix Mendelssohn', array['entrada','salida']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/marcha-nupcial.mp3', false, 18),
  ('Beauty and the Beast', 'La Bella y la Bestia', array['entrada']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/beauty-and-the-beast.mp3', false, 19),
  ('Mi corazón encantado', 'Dragon Ball GT', array['entrada']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/mi-corazon-encantado.mp3', false, 20),
  ('All I Ask of You', 'El fantasma de la ópera', array['entrada','firma']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/all-i-ask-of-you.mp3', false, 21),
  ('Enchanted', 'Taylor Swift', array['entrada']::text[], null, false, 22),
  ('Until I Found You', 'Stephen Sanchez', array['entrada']::text[], null, false, 23),
  ('Here Comes the Bride', 'Richard Wagner', array['entrada']::text[], null, false, 24),
  ('Hasta mi final', 'Il Divo', array['anillos','salida']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/hasta-mi-final.mp3', true, 30),
  ('Por ti seré', 'Il Divo', array['anillos']::text[], null, false, 31),
  ('Ho Hey', 'The Lumineers', array['anillos']::text[], null, false, 32),
  ('You''re the Best Thing', 'The Style Council', array['anillos','salida']::text[], null, false, 33),
  ('How Long Will I Love You', 'Ellie Goulding', array['anillos']::text[], null, false, 34),
  ('Your Song', 'Elton John', array['anillos']::text[], null, false, 35),
  ('The Swan', 'Camille Saint-Saëns', array['firma']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/the-swan.mp3', true, 40),
  ('No hay nadie más', 'Sebastián Yatra', array['firma']::text[], 'https://elviolindececi.com/mi-boda/audio/catalogo/no-hay-nadie-mas.mp3', false, 41),
  ('Latch', 'Sam Smith', array['firma']::text[], null, false, 42),
  ('Signed, Sealed, Delivered', 'Stevie Wonder', array['firma']::text[], null, false, 43),
  ('Viva la vida', 'Coldplay', array['salida']::text[], 'https://elviolindececi.com/mi-boda/audio/viva-la-vida.mp3', true, 50),
  ('A Sky Full of Stars', 'Coldplay', array['salida']::text[], null, false, 51),
  ('Uptown Funk', 'Bruno Mars', array['salida']::text[], null, false, 52),
  ('Shut Up and Dance', 'Walk the Moon', array['salida']::text[], null, false, 53),
  ('I Gotta Feeling', 'The Black Eyed Peas', array['salida']::text[], null, false, 54),
  ('Can''t Stop the Feeling!', 'Justin Timberlake', array['salida']::text[], null, false, 55),
  ('Happy', 'Pharrell Williams', array['salida']::text[], null, false, 56),
  ('Hallelujah', 'Leonard Cohen', array['aleluya']::text[], null, true, 60),
  ('Ave María', 'Franz Schubert', array['comunion']::text[], null, true, 70)
) v(title, artist, moments, audio_url, recommended, sort)
where not exists (select 1 from public.pwe_library);
