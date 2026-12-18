do $t$
declare
  ceci uuid := gen_random_uuid(); s1 uuid := gen_random_uuid(); b1 uuid := gen_random_uuid();
  w1 uuid; w2 uuid; tok1 text; tokb text; n int; res text := ''; ok int := 0; total int := 0;
begin
  insert into auth.users(id, email, email_confirmed_at, aud, role) values
    (ceci, 'pwe-test-admin@example.com', now(), 'authenticated', 'authenticated'),
    (s1, 'pwe-test-sofia@example.com', now(), 'authenticated', 'authenticated'),
    (b1, 'pwe-test-ana@example.com', now(), 'authenticated', 'authenticated');
  insert into public.pwe_admins values (ceci, 'admin', now());

  -- como admin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', ceci, 'role', 'authenticated')::text, true);
  insert into pwe_weddings(partner1, partner2, wedding_at, package, status) values ('T1','T2', now() + interval '200 days', 'signature', 'confirmed') returning id into w1;
  insert into pwe_weddings(partner1, partner2, wedding_at, package, status) values ('T3','T4', now() + interval '100 days', 'ensemble', 'confirmed') returning id into w2;
  perform pwe_generate_tasks(w1); perform pwe_generate_tasks(w2);
  tok1 := pwe_create_invitation(w1, 'pwe-test-sofia@example.com');
  tokb := pwe_create_invitation(w2, 'pwe-test-ana@example.com');

  -- como Sofía
  perform set_config('request.jwt.claims', json_build_object('sub', s1, 'role', 'authenticated')::text, true);
  total := total + 1; select count(*) into n from pwe_weddings; if n = 0 then ok := ok + 1; else res := res || ' [ve bodas antes de aceptar]'; end if;
  total := total + 1; begin perform pwe_accept_invitation(tokb); res := res || ' [usó invitación ajena]'; exception when others then ok := ok + 1; end;
  total := total + 1; if pwe_accept_invitation(tok1) = w1 then ok := ok + 1; else res := res || ' [no aceptó la propia]'; end if;
  total := total + 1; select count(*) into n from pwe_weddings; if n = 1 then ok := ok + 1; else res := res || ' [ve ' || n || ' bodas]'; end if;
  total := total + 1; select count(*) into n from pwe_tasks where wedding_id = w2; if n = 0 then ok := ok + 1; else res := res || ' [ve tareas ajenas]'; end if;
  total := total + 1; update pwe_weddings set package = 'ensemble', benefits = '{video_privado}' where id = w1; get diagnostics n = row_count; if n = 0 then ok := ok + 1; else res := res || ' [cambió paquete]'; end if;
  total := total + 1; begin insert into pwe_admins values (s1, 'admin', now()); res := res || ' [se hizo admin]'; exception when others then ok := ok + 1; end;
  total := total + 1; begin insert into pwe_questionnaire(wedding_id, question_id, answer) values (w2, 1, 'x'); res := res || ' [escribió cuestionario ajeno]'; exception when others then ok := ok + 1; end;
  total := total + 1; begin insert into pwe_questionnaire(wedding_id, question_id, answer) values (w1, 1, 'ok'); ok := ok + 1; exception when others then res := res || ' [no guarda su respuesta: ' || sqlerrm || ']'; end;
  total := total + 1; select count(*) into n from pwe_invitations; if n = 0 then ok := ok + 1; else res := res || ' [ve invitaciones]'; end if;
  total := total + 1; begin perform pwe_set_task_done((select id from pwe_tasks where wedding_id = w1 and assignee = 'admin' limit 1), true); res := res || ' [completó tarea de Ceci]'; exception when others then ok := ok + 1; end;
  total := total + 1; begin perform pwe_accept_invitation(tok1); res := res || ' [reusó invitación]'; exception when others then ok := ok + 1; end;

  -- anónimo
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{}', true);
  total := total + 1; begin select count(*) into n from pwe_weddings; res := res || ' [anon lee bodas]'; exception when others then ok := ok + 1; end;

  raise exception 'RESULTADO PRUEBAS: % de % OK.%  (todo se deshizo: no quedó ningún dato de prueba)', ok, total, coalesce(nullif(res, ''), ' Sin fallas.');
end $t$;
