-- 021 · Asesoramiento de protocolo: solo si la pareja lo quiere.
alter table public.pwe_weddings add column if not exists protocol_advice boolean;

create or replace function public.pwe_set_protocol_advice(wid uuid, p_value boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.pwe_is_member(wid) or public.pwe_is_admin()) then
    raise exception 'Sin acceso.' using errcode = '42501';
  end if;
  update public.pwe_weddings set protocol_advice = p_value where id = wid;
end $$;
revoke all on function public.pwe_set_protocol_advice(uuid, boolean) from public;
grant execute on function public.pwe_set_protocol_advice(uuid, boolean) to authenticated;
