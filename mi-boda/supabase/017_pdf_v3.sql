-- 017 · PDF con la estética actual (v3) como diseño por defecto; los anteriores quedan como alternativa.
alter table public.pwe_quotes drop constraint if exists pwe_quotes_pdf_style_check;
alter table public.pwe_quotes add constraint pwe_quotes_pdf_style_check check (pdf_style in ('v3','deck','beige'));
alter table public.pwe_quotes alter column pdf_style set default 'v3';
update public.pwe_quotes set pdf_style = 'v3' where pdf_style = 'deck';
