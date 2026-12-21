-- 014 · Presupuestos para bodas, XV años y eventos corporativos + CRM de seguimiento.
--  · Ítems "option" (experiencias para elegir, no suman) e "item" (conceptos que suman).
--  · Tipo de evento, origen del contacto, próxima acción, monto vendido y motivo de pérdida.
--  · Cobros de presupuestos que no tienen ficha de boda (XV, corporativos).

alter table public.pwe_quotes
  add column if not exists event_type     text not null default 'boda' check (event_type in ('boda','xv','corporativo','otro')),
  add column if not exists source         text check (char_length(source) <= 40),
  add column if not exists next_action_on date,
  add column if not exists next_action    text check (char_length(next_action) <= 200),
  add column if not exists accepted_amount numeric(14,2) check (accepted_amount >= 0),
  add column if not exists accepted_label text check (char_length(accepted_label) <= 120),
  add column if not exists lost_reason    text check (char_length(lost_reason) <= 200);
alter table public.pwe_quotes alter column deposit_pct set default 50;

create table if not exists public.pwe_quote_payments (
  id         uuid primary key default gen_random_uuid(),
  quote_id   uuid not null references public.pwe_quotes(id) on delete cascade,
  amount     numeric(14,2) not null check (amount > 0),
  paid_on    date not null default current_date,
  concept    text not null default 'Pago' check (char_length(concept) between 1 and 80),
  method     text check (char_length(method) <= 40),
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists pwe_quote_payments_quote on public.pwe_quote_payments(quote_id, paid_on);
alter table public.pwe_quote_payments enable row level security;
drop policy if exists pwe_quote_payments_admin on public.pwe_quote_payments;
create policy pwe_quote_payments_admin on public.pwe_quote_payments for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());
revoke all on public.pwe_quote_payments from anon, authenticated;
grant select, insert, update, delete on public.pwe_quote_payments to authenticated;

create or replace function public.pwe_quote_public(p_token text, p_count boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare q public.pwe_quotes; sub numeric; items jsonb;
begin
  if p_token is null or char_length(p_token) < 32 then return null; end if;
  select * into q from public.pwe_quotes where token = p_token;
  if not found then return null; end if;
  if q.status = 'draft' and not public.pwe_is_admin() then return null; end if;
  if p_count and not public.pwe_is_admin() then
    update public.pwe_quotes set view_count = view_count + 1, viewed_at = now() where id = q.id;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'kind', coalesce(nullif(e->>'kind',''), 'item'), 'key', e->>'key', 'line', e->>'line', 'tier', e->>'tier',
           'label', e->>'label', 'scope', e->>'scope', 'detail', e->>'detail',
           'amount', coalesce(nullif(e->>'amount','')::numeric, 0), 'featured', coalesce((e->>'featured')::boolean, false))), '[]'::jsonb),
         coalesce(sum(case when coalesce(e->>'kind','item') = 'option' then 0 else coalesce(nullif(e->>'amount','')::numeric, 0) end), 0)
    into items, sub from jsonb_array_elements(q.items) e;
  return jsonb_build_object(
    'event_type', q.event_type,
    'partner1', q.partner1, 'partner2', q.partner2, 'event_date', q.event_date, 'venue', q.venue, 'city', q.city,
    'violinist', q.violinist, 'violinist_name', q.violinist_name, 'package_name', q.package_name,
    'items', items, 'subtotal', sub, 'discount', q.discount, 'total', greatest(sub - q.discount, 0),
    'currency', q.currency, 'deposit_pct', q.deposit_pct, 'valid_until', q.valid_until,
    'intro', q.intro, 'notes', q.notes, 'status', q.status, 'created_at', q.created_at);
end $$;
revoke all on function public.pwe_quote_public(text, boolean) from public;
grant execute on function public.pwe_quote_public(text, boolean) to anon, authenticated;
