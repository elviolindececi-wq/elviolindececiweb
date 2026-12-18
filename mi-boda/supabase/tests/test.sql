\set ON_ERROR_STOP 0
\set QUIET 1
grant create on schema public to authenticated;
-- usuarios
insert into auth.users values
 ('00000000-0000-0000-0000-00000000000a','ceci@x.com',now()),
 ('00000000-0000-0000-0000-0000000000a1','sofia@x.com',now()),
 ('00000000-0000-0000-0000-0000000000a2','santi@x.com',now()),
 ('00000000-0000-0000-0000-0000000000b1','ana@x.com',now()),
 ('00000000-0000-0000-0000-0000000000c1','intruso@x.com',now()),
 ('00000000-0000-0000-0000-0000000000d1','noverif@x.com',null);
insert into pwe_admins values ('00000000-0000-0000-0000-00000000000a');

create or replace function as_user(uid text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', json_build_object('sub',uid,'role','authenticated')::text, false); end $$;
grant execute on function as_user(text) to authenticated;

-- ADMIN crea 2 bodas
set role authenticated; select as_user('00000000-0000-0000-0000-00000000000a');
insert into pwe_weddings(id,partner1,partner2,wedding_at,package,services,status) values
 ('11111111-1111-1111-1111-111111111111','Sofía','Santiago','2027-10-23 18:00-03','signature','{ceremonia_religiosa}','confirmed'),
 ('22222222-2222-2222-2222-222222222222','Ana','Martín','2027-03-12 19:00-03','ensemble','{}','confirmed'),
 ('33333333-3333-3333-3333-333333333333','Lu','Andrés','2027-06-05 19:00-03','signature','{}','pending');
select pwe_generate_tasks('11111111-1111-1111-1111-111111111111');
select pwe_generate_tasks('22222222-2222-2222-2222-222222222222');
create table tok as select
 pwe_create_invitation('11111111-1111-1111-1111-111111111111','Sofia@X.com') a1,
 pwe_create_invitation('11111111-1111-1111-1111-111111111111','santi@x.com') a2,
 pwe_create_invitation('22222222-2222-2222-2222-222222222222','ana@x.com') b1,
 pwe_create_invitation('33333333-3333-3333-3333-333333333333','intruso@x.com') c1,
 pwe_create_invitation('22222222-2222-2222-2222-222222222222','noverif@x.com') d1;
reset role;
grant select on tok to authenticated;
