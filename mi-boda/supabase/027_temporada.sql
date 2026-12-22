-- 027 · Cuántas parejas de Ceci hay en una temporada (solo el número, para la página pública de Novias VIP).
create or replace function public.pwe_season_count(p_year int) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.pwe_weddings
   where violinist <> 'equipo' and status <> 'cancelled'
     and extract(year from wedding_at at time zone time_zone) = p_year;
$$;
revoke all on function public.pwe_season_count(int) from public;
grant execute on function public.pwe_season_count(int) to anon, authenticated;
