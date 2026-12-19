-- =====================================================================
-- 006 · Honorarios en la ficha, journey controlado por Ceci y notas internas privadas
-- =====================================================================

-- 1) Paquete con nombre libre y resumen de honorarios (lo ve la pareja; lo edita solo Ceci).
alter table public.pwe_weddings
  add column if not exists package_name text check (char_length(package_name) <= 80),
  add column if not exists currency     text not null default 'PYG' check (currency in ('PYG','USD','BRL','ARS','EUR')),
  add column if not exists total_fee    numeric(14,2) check (total_fee is null or total_fee >= 0),
  add column if not exists deposit      numeric(14,2) check (deposit is null or deposit >= 0);

-- 2) Notas internas: se mueven a una tabla que solo ve administración
--    (antes estaban en la fila de la boda, legible por la pareja vía API).
create table if not exists public.pwe_wedding_private (
  wedding_id  uuid primary key references public.pwe_weddings(id) on delete cascade,
  admin_notes text check (char_length(admin_notes) <= 4000),
  updated_at  timestamptz not null default now()
);
alter table public.pwe_wedding_private enable row level security;
drop policy if exists pwe_private_admin on public.pwe_wedding_private;
create policy pwe_private_admin on public.pwe_wedding_private for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());
grant select, insert, update, delete on public.pwe_wedding_private to authenticated;
revoke all on public.pwe_wedding_private from anon;

insert into public.pwe_wedding_private(wedding_id, admin_notes)
  select id, admin_notes from public.pwe_weddings where admin_notes is not null
  on conflict (wedding_id) do update set admin_notes = excluded.admin_notes;
alter table public.pwe_weddings drop column if exists admin_notes;

-- 3) Journey: solo administración tilda o destilda tareas.
create or replace function public.pwe_set_task_done(task uuid, done boolean) returns void
language plpgsql security definer set search_path = public as $$
declare t public.pwe_tasks;
begin
  if not public.pwe_is_admin() then raise exception 'Las tareas del journey las marca Ceci.' using errcode = '42501'; end if;
  select * into t from public.pwe_tasks where id = task;
  if not found then raise exception 'Tarea inexistente.'; end if;
  update public.pwe_tasks
     set status = case when done then 'done' else 'pending' end,
         completed_at = case when done then now() else null end,
         completed_by = case when done then auth.uid() else null end
   where id = task;
  perform public.pwe_log(t.wedding_id, case when done then 'task.done' else 'task.undo' end, task::text);
end $$;
