-- Acceso con Google: la novia entra con su Gmail y, si Ceci habilitó ese correo
-- (invitación vigente para una reserva confirmada), queda asociada a su boda.
-- Google entrega correos verificados; igual se exige email_confirmed_at.
create or replace function public.pwe_claim_access() returns integer
language plpgsql security definer set search_path = public as $$
declare u_email text; u_confirmed timestamptz; inv record; n integer := 0;
begin
  if auth.uid() is null then raise exception 'Iniciá sesión primero.' using errcode = '42501'; end if;
  select lower(email), email_confirmed_at into u_email, u_confirmed from auth.users where id = auth.uid();
  if u_confirmed is null or u_email is null then return 0; end if;
  for inv in
    select i.* from public.pwe_invitations i join public.pwe_weddings w on w.id = i.wedding_id
     where i.email = u_email and i.accepted_at is null and i.revoked_at is null
       and i.expires_at > now() and w.status = 'confirmed'
     for update of i
  loop
    insert into public.pwe_members(wedding_id, user_id, email) values (inv.wedding_id, auth.uid(), u_email)
      on conflict (wedding_id, user_id) do nothing;
    update public.pwe_invitations set accepted_at = now(), accepted_by = auth.uid() where id = inv.id;
    perform public.pwe_log(inv.wedding_id, 'access.claim', u_email);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.pwe_claim_access() from public, anon;
grant execute on function public.pwe_claim_access() to authenticated;
