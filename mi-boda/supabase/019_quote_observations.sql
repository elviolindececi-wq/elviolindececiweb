-- 019 · Observaciones por presupuesto (bodas, XV y corporativos)
alter table public.pwe_quotes add column if not exists observations text;
alter table public.pwe_quotes drop constraint if exists pwe_quotes_observations_len;
alter table public.pwe_quotes add constraint pwe_quotes_observations_len check (char_length(observations) <= 3000);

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
           'amount', coalesce(nullif(e->>'amount','')::numeric, 0), 'featured', coalesce((e->>'featured')::boolean, false),
           'instruments', case when jsonb_typeof(e->'instruments') = 'array' then e->'instruments' else '[]'::jsonb end,
           'includes', case when jsonb_typeof(e->'includes') = 'array' then e->'includes' else '[]'::jsonb end)), '[]'::jsonb),
         coalesce(sum(case when coalesce(e->>'kind','item') = 'option' then 0 else coalesce(nullif(e->>'amount','')::numeric, 0) end), 0)
    into items, sub from jsonb_array_elements(q.items) e;
  return jsonb_build_object(
    'event_type', q.event_type,
    'partner1', q.partner1, 'partner2', q.partner2, 'event_date', q.event_date, 'venue', q.venue, 'city', q.city,
    'violinist', q.violinist, 'violinist_name', q.violinist_name, 'package_name', q.package_name,
    'items', items, 'subtotal', sub, 'discount', q.discount, 'total', greatest(sub - q.discount, 0),
    'currency', q.currency, 'deposit_pct', q.deposit_pct, 'valid_until', q.valid_until,
    'pdf_style', q.pdf_style, 'intro', q.intro, 'notes', q.notes, 'observations', q.observations, 'status', q.status, 'created_at', q.created_at);
end $$;
revoke all on function public.pwe_quote_public(text, boolean) from public;
grant execute on function public.pwe_quote_public(text, boolean) to anon, authenticated;
