-- Keep-alive: función mínima que el ping programado llama para que el plan gratis no pause el proyecto.
-- No devuelve ni modifica datos de parejas.
create or replace function public.pwe_ping() returns timestamptz
language sql stable security definer set search_path = public as $$ select now() $$;
revoke execute on function public.pwe_ping() from public;
grant execute on function public.pwe_ping() to anon, authenticated;
