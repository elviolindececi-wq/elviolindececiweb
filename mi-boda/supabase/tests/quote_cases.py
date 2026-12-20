exec(open("/home/claude/pwe/cases.py").read().split("r=[]")[0])
import subprocess
def anon(sql):
    p=subprocess.run(["psql","-h","/tmp/pg","-p","5544","-U","postgres","-d","pwe","-At","-c","set role anon; "+sql],capture_output=True,text=True)
    return p.returncode, (p.stdout.strip().splitlines() or [""])[-1], p.stderr.strip()
r=[]
run(S1,"select pwe_accept_invitation((select a1 from tok))",name="(prep) Sofía entra")
items='[{"label":"Ceremonia religiosa","detail":"Entradas y salida","amount":3000000},{"label":"Cóctel","amount":"1500000"}]'
r.append(run(A,f"insert into pwe_quotes(partner1,partner2,items,discount,event_date) values ('Laura','Andrés','{items}',500000,'2027-10-02') returning char_length(token)",expect=64,name="Ceci crea un presupuesto (token largo)"))
tok=subprocess.run(["psql","-h","/tmp/pg","-p","5544","-U","postgres","-d","pwe","-At","-c","select token from pwe_quotes limit 1"],capture_output=True,text=True).stdout.strip()
c,o,e=anon(f"select coalesce(pwe_quote_public('{tok}')::text,'NULL')"); r.append(o=="NULL"); print("PASS" if o=="NULL" else "FAIL","| Borrador no visible por link")
run(A,"update pwe_quotes set status='sent'",name="(prep) enviado")
c,o,e=anon(f"select (pwe_quote_public('{tok}'))->>'total'"); ok_=float(o or 0)==4000000; r.append(ok_); print("PASS" if ok_ else "FAIL","| Link público muestra el total (subtotal − descuento)",o,e[:80])
c,o,e=anon(f"select pwe_quote_public('{tok}') ? 'token' or pwe_quote_public('{tok}') ? 'client_phone'"); ok_=o=="f"; r.append(ok_); print("PASS" if ok_ else "FAIL","| La vista pública no expone token ni teléfono")
c,o,e=anon("select coalesce(pwe_quote_public('x')::text,'NULL')"); ok_=o=="NULL"; r.append(ok_); print("PASS" if ok_ else "FAIL","| Token inválido no devuelve nada")
c,o,e=anon("select count(*) from pwe_quotes"); ok_=c!=0; r.append(ok_); print("PASS" if ok_ else "FAIL","| Anónimo no puede listar presupuestos")
r.append(run(S1,"select count(*) from pwe_quotes",expect=0,name="Una pareja no ve presupuestos"))
r.append(run(S1,"insert into pwe_quotes(partner1) values ('X') returning id",False,name="Una pareja no crea presupuestos"))
r.append(run(A,"select view_count from pwe_quotes",expect=3,name="Se cuentan las vistas del link"))
r.append(run(A,f"select pwe_quote_public('{tok}', true) is not null; select view_count from pwe_quotes",expect=3,name="Las vistas de Ceci no cuentan"))
r.append(run(A,"insert into pwe_quotes(partner1,items) values ('X','{}') returning id",False,name="Ítems deben ser una lista"))
r.append(run(A,"insert into pwe_quotes(partner1,deposit_pct) values ('X',120) returning id",False,name="Seña máxima 100 %"))
print(f"\n{sum(r)}/{len(r)} pruebas de presupuestos OK")
