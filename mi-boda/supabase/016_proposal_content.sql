-- 016 · Contenido editable de las propuestas (Ceci lo edita desde el panel) + fotos públicas.
--   pwe_content: un registro por tipo de evento (boda, xv, corporativo) con todas las secciones en jsonb.
--   Lectura pública (es lo que ve el cliente en la propuesta); escritura solo admin.
--   Bucket público pwe-public para portada, galería de novios y equipos.
--   Los paquetes de cada presupuesto suman instrumentos e "incluye" (se exponen en la vista pública).

create table if not exists public.pwe_content (
  event_type text primary key check (event_type in ('boda','xv','corporativo')),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 400000),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
alter table public.pwe_content enable row level security;
drop policy if exists pwe_content_read on public.pwe_content;
create policy pwe_content_read on public.pwe_content for select to anon, authenticated using (true);
drop policy if exists pwe_content_admin on public.pwe_content;
create policy pwe_content_admin on public.pwe_content for all to authenticated using (public.pwe_is_admin()) with check (public.pwe_is_admin());
grant select on public.pwe_content to anon, authenticated;
grant insert, update, delete on public.pwe_content to authenticated;

create or replace function public.pwe_content_touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); new.updated_by = auth.uid(); return new; end $$;
drop trigger if exists pwe_content_touch on public.pwe_content;
create trigger pwe_content_touch before update on public.pwe_content for each row execute function public.pwe_content_touch();

do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
    values ('pwe-public', 'pwe-public', true, 8388608, array['image/jpeg','image/png','image/webp'])
    on conflict (id) do nothing;
    execute 'drop policy if exists pwe_public_admin_insert on storage.objects';
    execute $p$create policy pwe_public_admin_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'pwe-public' and public.pwe_is_admin())$p$;
    execute 'drop policy if exists pwe_public_admin_update on storage.objects';
    execute $p$create policy pwe_public_admin_update on storage.objects for update to authenticated
      using (bucket_id = 'pwe-public' and public.pwe_is_admin())$p$;
    execute 'drop policy if exists pwe_public_admin_delete on storage.objects';
    execute $p$create policy pwe_public_admin_delete on storage.objects for delete to authenticated
      using (bucket_id = 'pwe-public' and public.pwe_is_admin())$p$;
  end if;
end $$;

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
    'pdf_style', q.pdf_style, 'intro', q.intro, 'notes', q.notes, 'status', q.status, 'created_at', q.created_at);
end $$;
revoke all on function public.pwe_quote_public(text, boolean) from public;
grant execute on function public.pwe_quote_public(text, boolean) to anon, authenticated;
