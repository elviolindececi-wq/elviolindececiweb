-- 013 · Presupuestos de Ceci: se arman en el panel y la pareja los ve en un link privado.

create table if not exists public.pwe_quotes (
  id             uuid primary key default gen_random_uuid(),
  token          text not null unique default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  partner1       text not null check (char_length(partner1) between 1 and 80),
  partner2       text not null default '' check (char_length(partner2) <= 80),
  client_phone   text check (char_length(client_phone) <= 40),
  client_email   text check (char_length(client_email) <= 120),
  event_date     date,
  venue          text check (char_length(venue) <= 120),
  city           text check (char_length(city) <= 80),
  violinist      text not null default 'ceci' check (violinist in ('ceci','equipo')),
  violinist_name text check (char_length(violinist_name) <= 60),
  package_name   text check (char_length(package_name) <= 60),
  items          jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 30),
  discount       numeric(14,2) not null default 0 check (discount >= 0),
  currency       text not null default 'PYG' check (currency in ('PYG','USD','BRL','ARS','EUR')),
  deposit_pct    int not null default 30 check (deposit_pct between 0 and 100),
  valid_until    date,
  intro          text check (char_length(intro) <= 3000),
  notes          text check (char_length(notes) <= 3000),
  status         text not null default 'draft' check (status in ('draft','sent','accepted','declined')),
  sent_at        timestamptz,
  decided_at     timestamptz,
  viewed_at      timestamptz,
  view_count     int not null default 0,
  wedding_id     uuid references public.pwe_weddings(id) on delete set null,
  created_by     uuid default auth.uid() references auth.users(id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists pwe_quotes_created on public.pwe_quotes(created_at desc);
alter table public.pwe_quotes enable row level security;
drop policy if exists pwe_quotes_admin on public.pwe_quotes;
create policy pwe_quotes_admin on public.pwe_quotes for all to authenticated
  using (public.pwe_is_admin()) with check (public.pwe_is_admin());
revoke all on public.pwe_quotes from anon, authenticated;
grant select, insert, update, delete on public.pwe_quotes to authenticated;

-- Vista pública por token (sin datos internos). Los borradores solo los ve el equipo.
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
  select coalesce(jsonb_agg(jsonb_build_object('label', e->>'label', 'detail', e->>'detail', 'amount', coalesce(nullif(e->>'amount','')::numeric, 0))), '[]'::jsonb),
         coalesce(sum(coalesce(nullif(e->>'amount','')::numeric, 0)), 0)
    into items, sub from jsonb_array_elements(q.items) e;
  return jsonb_build_object(
    'partner1', q.partner1, 'partner2', q.partner2, 'event_date', q.event_date, 'venue', q.venue, 'city', q.city,
    'violinist', q.violinist, 'violinist_name', q.violinist_name, 'package_name', q.package_name,
    'items', items, 'subtotal', sub, 'discount', q.discount, 'total', greatest(sub - q.discount, 0),
    'currency', q.currency, 'deposit_pct', q.deposit_pct, 'valid_until', q.valid_until,
    'intro', q.intro, 'notes', q.notes, 'status', q.status, 'created_at', q.created_at);
end $$;
revoke all on function public.pwe_quote_public(text, boolean) from public;
grant execute on function public.pwe_quote_public(text, boolean) to anon, authenticated;
