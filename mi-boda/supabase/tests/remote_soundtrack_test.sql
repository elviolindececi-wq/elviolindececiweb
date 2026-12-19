do $t$
declare ceci uuid := gen_random_uuid(); s1 uuid := gen_random_uuid(); b1 uuid := gen_random_uuid();
  w1 uuid; w2 uuid; m1 uuid; n int; ok int := 0; total int := 0; res text := ''; v boolean;
begin
  insert into auth.users(id, email, email_confirmed_at, aud, role) values
    (ceci,'pwe-t-admin@example.com',now(),'authenticated','authenticated'),(s1,'pwe-t-sofia@example.com',now(),'authenticated','authenticated'),(b1,'pwe-t-ana@example.com',now(),'authenticated','authenticated');
  insert into public.pwe_admins values (ceci,'admin',now());
  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims', json_build_object('sub',ceci,'role','authenticated')::text, true);
  insert into pwe_weddings(partner1,partner2,wedding_at,package,status,services) values ('T1','T2',now()+interval '200 days','signature','confirmed','{ceremonia_religiosa,primer_baile}') returning id into w1;
  insert into pwe_weddings(partner1,partner2,wedding_at,package,status) values ('T3','T4',now()+interval '90 days','ensemble','confirmed') returning id into w2;
  total := total + 1; if pwe_generate_moments(w1) = 9 then ok := ok + 1; else res := res || ' [momentos]'; end if;
  select id into m1 from pwe_moments where wedding_id = w1 and key = 'entrada_novia';
  insert into pwe_members(wedding_id,user_id,email) values (w1,s1,'pwe-t-sofia@example.com'),(w2,b1,'pwe-t-ana@example.com');
  perform set_config('request.jwt.claims', json_build_object('sub',s1,'role','authenticated')::text, true);
  total := total + 1; begin insert into pwe_songs(moment_id,title,is_choice) values (m1,'A Thousand Years',true) returning is_choice into v; if not v then ok := ok + 1; else res := res || ' [pareja eligió]'; end if; exception when others then res := res || ' [no propone: ' || sqlerrm || ']'; end;
  total := total + 1; if (select status from pwe_moments where id = m1) = 'proposed' then ok := ok + 1; else res := res || ' [estado]'; end if;
  total := total + 1; begin perform pwe_set_moment_status(m1,'approved'); res := res || ' [pareja aprobó]'; exception when others then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub',b1,'role','authenticated')::text, true);
  total := total + 1; select count(*) into n from pwe_songs where wedding_id = w1; if n = 0 then ok := ok + 1; else res := res || ' [Ana ve canciones ajenas]'; end if;
  total := total + 1; begin insert into pwe_songs(moment_id,title) values (m1,'hack'); res := res || ' [Ana escribió]'; exception when others then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub',ceci,'role','authenticated')::text, true);
  total := total + 1; begin update pwe_songs set is_choice = true where moment_id = m1; perform pwe_set_moment_status(m1,'approved'); ok := ok + 1; exception when others then res := res || ' [Ceci no aprueba: ' || sqlerrm || ']'; end;
  perform set_config('request.jwt.claims', json_build_object('sub',s1,'role','authenticated')::text, true);
  total := total + 1; begin insert into pwe_songs(moment_id,title) values (m1,'otra'); res := res || ' [agregó tras aprobar]'; exception when others then ok := ok + 1; end;
  perform set_config('role','anon',true); perform set_config('request.jwt.claims','{}',true);
  total := total + 1; begin select count(*) into n from pwe_songs; res := res || ' [anon lee]'; exception when others then ok := ok + 1; end;
  raise exception 'RESULTADO BANDA SONORA: % de % OK.% (todo se deshizo)', ok, total, coalesce(nullif(res,''),' Sin fallas.');
end $t$;
