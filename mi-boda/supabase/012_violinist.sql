-- 012 · Quién toca en la boda: Ceci (experiencia Novios VIP) o una violinista del equipo.
alter table public.pwe_weddings
  add column if not exists violinist text not null default 'ceci' check (violinist in ('ceci','equipo')),
  add column if not exists violinist_name text check (char_length(violinist_name) <= 60);
