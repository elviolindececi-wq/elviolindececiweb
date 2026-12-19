-- 011 · Instagram de la pareja y autorización para compartir fotos en redes (los carga Ceci).
alter table public.pwe_weddings
  add column if not exists instagram1 text check (char_length(instagram1) <= 40),
  add column if not exists instagram2 text check (char_length(instagram2) <= 40),
  add column if not exists social_ok boolean not null default false;
