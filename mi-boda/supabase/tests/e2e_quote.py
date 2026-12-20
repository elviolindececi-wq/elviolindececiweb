import base64, json, subprocess, threading, time, functools, http.server, socketserver, urllib.request, sys
from playwright.sync_api import sync_playwright

P = "psql -h /tmp/pg -p 5544 -U postgres"
def sh(c): return subprocess.run(c, shell=True, capture_output=True, text=True)
sh(f'{P} -qc "drop database if exists pwe" && {P} -qc "create database pwe"')
sh(f"{P} -d pwe -q -f /home/claude/pwe/stub.sql")
sh(f'{P} -d pwe -qc "alter default privileges in schema public revoke all on tables from anon, authenticated, service_role"')
for f in ["001_private_wedding_experience","002_grants","003_keepalive","004_google_access","005_soundtrack","006_fees_and_tasks","007_package_planner_moments","008_welcome_cards","009_card_pieces","010_payments_story","011_instagram","012_violinist","013_quotes"]:
    r = sh(f"{P} -d pwe -q -v ON_ERROR_STOP=1 -f /home/claude/evdc-web/mi-boda/supabase/{f}.sql")
    assert r.returncode == 0, r.stderr
U = {"ceci": ("00000000-0000-0000-0000-00000000000a", "elviolindececi@gmail.com"),
     "sofia": ("00000000-0000-0000-0000-0000000000a1", "sofia@ejemplo.com"),
     "otro": ("00000000-0000-0000-0000-0000000000c1", "otro@ejemplo.com")}
for uid, em in U.values():
    sh(f"""{P} -d pwe -qc "insert into auth.users values ('{uid}','{em}',now())" """)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.ThreadingTCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 8097), functools.partial(Q, directory="/home/claude/evdc-web"))
srv.allow_reuse_address = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
api = subprocess.Popen([sys.executable, "/home/claude/pwe/mockapi.py", "8799"])
time.sleep(1)
BUNDLE = open("/home/claude/pwe/supabase-esm.js").read()

def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")
def session(who):
    uid, em = U[who]
    tok = b64({"alg": "HS256", "typ": "JWT"}) + "." + b64({"sub": uid, "email": em, "role": "authenticated", "exp": 4102444800}) + ".x"
    return json.dumps({"access_token": tok, "refresh_token": "r", "token_type": "bearer", "expires_in": 3600, "expires_at": 4102444800,
                       "user": {"id": uid, "email": em, "aud": "authenticated", "role": "authenticated"}})

def proxy(route):
    req = route.request
    url = req.url.replace("https://otpuehfoxrlhjskncebz.supabase.co", "http://127.0.0.1:8799")
    hdr = {k: v for k, v in req.headers.items() if k.lower() in ("authorization", "accept", "prefer", "content-type")}
    rq = urllib.request.Request(url, data=req.post_data_buffer, headers=hdr, method=req.method)
    try:
        with NOPROXY.open(rq, timeout=15) as resp: route.fulfill(status=resp.status, body=resp.read(), headers={"content-type": "application/json", "access-control-allow-origin": "*"})
    except urllib.error.HTTPError as e:
        route.fulfill(status=e.code, body=e.read(), headers={"content-type": "application/json", "access-control-allow-origin": "*"})

NOPROXY = urllib.request.build_opener(urllib.request.ProxyHandler({}))
errors = []
def page_for(b, who, mobile=False):
    ctx = b.new_context(viewport={"width": 390, "height": 844} if mobile else {"width": 1366, "height": 900}, device_scale_factor=1)
    ctx.add_init_script(f"localStorage.setItem('sb-otpuehfoxrlhjskncebz-auth-token', {json.dumps(session(who))});")
    ctx.route("https://otpuehfoxrlhjskncebz.supabase.co/**", proxy)
    ctx.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(status=200, body=BUNDLE, headers={"content-type": "application/javascript", "access-control-allow-origin": "*"}))
    ctx.route("https://fonts.googleapis.com/**", lambda r: r.abort())
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(f"{who}: {e}"))
    pg.on("console", lambda m: m.type == "error" and errors.append(f"{who} console: {m.text}"))
    return pg



import os, shutil, re as _re
res = []
def ok(c, name): res.append(bool(c)); print("PASS" if c else "FAIL", "|", name)
sh(f"""{P} -d pwe -qc "insert into pwe_admins values ('{U['ceci'][0]}') on conflict do nothing" """)
def anon_page(b, mobile=False):
    ctx = b.new_context(viewport={"width": 390, "height": 844} if mobile else {"width": 1366, "height": 900})
    ctx.route("https://otpuehfoxrlhjskncebz.supabase.co/**", proxy)
    ctx.route("https://fonts.googleapis.com/**", lambda r: r.abort())
    ctx.route("https://www.googletagmanager.com/**", lambda r: r.abort())
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errors.append("anon " + str(e))); return pg
with sync_playwright() as p:
    b = p.chromium.launch()
    a = page_for(b, "ceci"); a.context.grant_permissions(["clipboard-read", "clipboard-write"], origin="http://127.0.0.1:8097")
    a.goto("http://127.0.0.1:8097/mi-boda/admin/#presupuestos"); a.wait_for_selector("text=Propuestas para parejas")
    ok(a.locator("nav a.on").inner_text() == "Presupuestos", "Sección Presupuestos en el panel")
    a.click("text=Nuevo presupuesto"); a.wait_for_selector("#qf")
    a.fill("[name=partner1]", "Laura"); a.fill("[name=partner2]", "Andrés"); a.fill("[name=client_phone]", "0981 555 444")
    a.fill("[name=event_date]", "2027-10-02"); a.fill("[name=venue]", "Estancia La Fortuna"); a.fill("[name=city]", "San Bernardino")
    a.fill(".q-item .ql", "Ceremonia religiosa"); a.fill(".q-item .qd", "Entradas, firmas y salida"); a.fill(".q-item .qa", "3.500.000")
    a.click("#add"); a.locator(".q-item .ql").nth(1).fill("Cóctel"); a.locator(".q-item .qa").nth(1).fill("1.500.000")
    a.fill("[name=discount]", "500.000"); a.wait_for_timeout(200)
    ok("Total Gs. 4.500.000" in a.inner_text("#sum").replace("\xa0", " ") and "seña Gs. 1.350.000" in a.inner_text("#sum").replace("\xa0", " "), "Totales en vivo (total, seña)")
    a.click("#qf button[type=submit]")
    try: a.wait_for_selector("text=Ya podés enviarlo", timeout=10000)
    except Exception: print("QM:", a.inner_text("#qm") if a.locator("#qm").count() else "-", a.url, errors); raise
    link = a.inner_text(".q-link").strip()
    ok(link.startswith("https://elviolindececi.com/mi-boda/propuesta/?t=") and len(link.split("t=")[1]) == 64, "Link privado generado")
    tok = link.split("t=")[1]
    wa = a.get_attribute("#qwa", "href") or ""
    ok(wa.startswith("https://wa.me/595981555444?text=") and tok in urllib.parse.unquote(wa), "WhatsApp a la pareja con el link")
    # borrador: no visible
    pub = anon_page(b); pub.goto(f"http://127.0.0.1:8097/mi-boda/propuesta/?t={tok}"); pub.wait_for_selector("h1")
    ok("No encontramos esta propuesta" in pub.inner_text("h1"), "Un borrador no se ve por el link")
    a.click("#qcopy"); a.wait_for_timeout(600)
    ok(tok in a.evaluate("navigator.clipboard.readText()"), "Copiar mensaje con link (marca como enviado)")
    pub.reload(); pub.wait_for_selector(".pp-hero h1")
    body = pub.inner_text("body").replace("\xa0", " ")
    ok("Laura & Andrés" in body and "Gs. 4.500.000" in body and "Faltan" in body, "La pareja ve su propuesta, total y cuenta regresiva")
    ok(pub.locator(".pp-peek .pp-card").count() == 6 and "Laura & Andrés" in pub.inner_text(".mock-portal"), "Primicia Novios VIP personalizada (6 piezas)")
    ok((pub.get_attribute(".pp-final .btn.light", "href") or "").startswith("https://wa.me/595985689454?text="), "Botón Reservar mi fecha a WhatsApp de Ceci")
    pub.screenshot(path="/home/claude/wc/prop_d.png", full_page=True)
    with pub.expect_download() as d: pub.click("#pdf")
    shutil.copy(d.value.path(), "/home/claude/wc/propuesta.pdf")
    info = sh("pdfinfo /home/claude/wc/propuesta.pdf").stdout
    ok("595.28 x 841.89" in info and d.value.suggested_filename == "Propuesta-Laura-y-Andres.pdf", f"PDF A4 ({d.value.suggested_filename})")
    pm = anon_page(b, True); pm.goto(f"http://127.0.0.1:8097/mi-boda/propuesta/?t={tok}"); pm.wait_for_selector(".pp-hero h1"); pm.screenshot(path="/home/claude/wc/prop_m.png", full_page=True)
    vc = sh(f"""{P} -d pwe -Atc "select view_count from pwe_quotes where token='{tok}'" """).stdout.strip()
    ok(vc == "2", f"Se cuentan las vistas de la pareja ({vc})")
    # aceptar y convertir
    a.reload(); a.wait_for_selector("[data-st=accepted]"); a.click("[data-st=accepted]"); a.wait_for_selector("#qconv")
    a.click("#qconv"); a.wait_for_selector("#wf")
    ok(a.input_value("#wf [name=partner1]") == "Laura" and a.input_value("#wf [name=date]") == "2027-10-02", "La ficha se completa con el presupuesto")
    a.click("#wf button[type=submit]")
    try: a.wait_for_url("**#boda/**", timeout=15000)
    except Exception: print("WM:", a.inner_text("#wm"), a.evaluate("[...document.querySelectorAll('#wf :invalid')].map(e=>e.name+':'+e.validationMessage)"), a.url); raise
    linked = sh(f"""{P} -d pwe -Atc "select (wedding_id is not null) from pwe_quotes where token='{tok}'" """).stdout.strip()
    tf = sh(f"""{P} -d pwe -Atc "select total_fee::int from pwe_weddings where partner1='Laura'" """).stdout.strip()
    ok(linked == "t" and tf == "4500000", "Boda creada y vinculada al presupuesto (total 4.500.000)")
    # Orpheo
    a.wait_for_timeout(2500); a.goto("http://127.0.0.1:8097/mi-boda/admin/#presupuesto/nuevo"); a.reload(); a.wait_for_selector("#qf")
    a.fill("[name=partner1]", "Paula"); a.select_option("[name=violinist]", "equipo"); a.fill("[name=violinist_name]", "Ana")
    a.fill(".q-item .qa", "2000000"); a.click("#qf button[type=submit]"); a.wait_for_selector("text=Ya podés enviarlo", timeout=10000)
    tok2 = a.inner_text(".q-link").strip().split("t=")[1]; a.click("#qcopy"); a.wait_for_timeout(500)
    pub.goto(f"http://127.0.0.1:8097/mi-boda/propuesta/?t={tok2}"); pub.wait_for_selector(".pp-hero h1")
    ok("Orpheo" in pub.inner_text(".pp-top") and pub.locator(".pp-peek .pp-card").count() == 2 and "Ana · Orpheo" in pub.inner_text(".pp-sign"), "Propuesta Orpheo con su marca y sin primicia VIP")
    pub.screenshot(path="/home/claude/wc/prop_orpheo.png", full_page=True)
    a.goto("http://127.0.0.1:8097/mi-boda/admin/#presupuestos"); a.wait_for_selector("table"); a.screenshot(path="/home/claude/wc/q_list.png", full_page=True)
    ok(a.locator("tr[data-q]").count() == 2, "Lista de presupuestos")
    b.close()
api.terminate(); api.wait(); srv.shutdown()
print("errores:", errors)
print(f"{sum(res)}/{len(res)} pruebas E2E de presupuestos OK")
