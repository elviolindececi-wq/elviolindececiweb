-- 028 · Guías exclusivas del blog: el texto completo solo lo leen las parejas con acceso (o Ceci).
create table if not exists public.pwe_articles (
  slug       text primary key check (slug ~ '^[a-z0-9-]{3,90}$'),
  title      text not null,
  html       text not null,
  updated_at timestamptz not null default now()
);
alter table public.pwe_articles enable row level security;
create or replace function public.pwe_is_couple() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pwe_members m join public.pwe_weddings w on w.id = m.wedding_id
                  where m.user_id = auth.uid() and w.status <> 'cancelled');
$$;
revoke all on function public.pwe_is_couple() from public, anon;
grant execute on function public.pwe_is_couple() to authenticated;
drop policy if exists pwe_articles_read on public.pwe_articles;
create policy pwe_articles_read on public.pwe_articles for select to authenticated using (public.pwe_is_couple() or public.pwe_is_admin());
drop policy if exists pwe_articles_admin on public.pwe_articles;
create policy pwe_articles_admin on public.pwe_articles for all to authenticated using (public.pwe_is_admin()) with check (public.pwe_is_admin());
grant select, insert, update, delete on public.pwe_articles to authenticated;
