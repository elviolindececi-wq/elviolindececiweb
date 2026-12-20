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


import os, shutil, io
shutil.rmtree("/tmp/mockstore", ignore_errors=True)
WID = "cab42f6b-57e3-4442-b54b-06a166080951"
sh(f"""{P} -d pwe -qc "insert into pwe_admins values ('{U['ceci'][0]}') on conflict do nothing" """)
r = sh(f"""{P} -d pwe -qc "insert into pwe_weddings(id,partner1,partner2,wedding_at,package,package_name,status,couple_phone,services,instagram1,instagram2,social_ok) values ('{WID}','Sofía','Santiago',now() - interval '1 day','signature','Signature','confirmed','0981 123 456','{{ceremonia_religiosa}}','@sofi.gomez','@santi.r',true)" """)
assert r.returncode == 0, r.stderr
res = []
def ok(c, name): res.append(bool(c)); print("PASS" if c else "FAIL", "|", name)
with sync_playwright() as p:
    b = p.chromium.launch()
    for mobile in (False, True):
        pg = page_for(b, "ceci", mobile); pg.context.grant_permissions(["clipboard-read", "clipboard-write"], origin="http://127.0.0.1:8097")
        pg.goto(f"http://127.0.0.1:8097/mi-boda/admin/#boda/{WID}")
        pg.get_by_role("tab", name="Tarjetas y cartas").click()
        pg.wait_for_selector("#wc-canvas", timeout=30000); pg.wait_for_timeout(600)
        tag = "móvil" if mobile else "compu"
        pg.screenshot(path=f"/home/claude/wc/e2e_{tag}.png", full_page=True)
        if mobile: continue
        ok("Dejé listas: Bienvenida, Hoy es el día, Ayer se casaron" in pg.inner_text("#wc-msg") and pg.locator("table >> tbody tr").count() == 1, "Al abrir por primera vez deja listas las 3 piezas")
        ok(pg.input_value("[name=n1]") == "Sofía" and pg.input_value("[name=n2]") == "Santiago", "Nombres cargados desde la ficha")
        txt = pg.input_value("#wc-text")
        ok(txt.startswith("Hola, Sofía y Santiago 🤍") and "https://elviolindececi.com/mi-boda/" in txt and txt.endswith("Con cariño,\nCeci."), "Mensaje personalizado")
        href = pg.get_attribute("#wc-wa", "href") or ""
        ok(href.startswith("https://wa.me/595981123456?text=Hola%2C%20Sof%C3%ADa"), "WhatsApp al número de la ficha (0981… → 595981…)")
        pg.click("#wc-copy"); pg.wait_for_timeout(200)
        ok(pg.evaluate("navigator.clipboard.readText()") == txt, "Copiar mensaje")
        with pg.expect_download() as d: pg.click("#wc-png")
        f = d.value.path(); from PIL import Image; im = Image.open(f)
        ok(im.size == (1080, 1528) and d.value.suggested_filename == "Bienvenida-Sofia-y-Santiago.png", f"PNG 1080×1528 ({d.value.suggested_filename})")
        shutil.copy(f, "/home/claude/wc/dl.png")
        with pg.expect_download() as d: pg.click("#wc-pdf")
        shutil.copy(d.value.path(), "/home/claude/wc/dl.pdf")
        info = sh("pdfinfo -box /home/claude/wc/dl.pdf").stdout
        ok("TrimBox:             8.50     8.50   428.03   603.78" in info and "436.535 x 612.283" in info, "PDF A5 + 3 mm de sangrado")
        # Nombres largos en vivo
        pg.fill("[name=n1]", "María de los Ángeles"); pg.fill("[name=n2]", "Juan Bautista Fernández"); pg.wait_for_timeout(400)
        ok("Hola, María de los Ángeles y Juan Bautista Fernández" in pg.input_value("#wc-text"), "Vista previa y mensaje se actualizan")
        pg.fill("[name=n2]", "Juan 🎉"); pg.wait_for_timeout(300)
        ok("usá solo letras" in pg.inner_text("#wc-msg") and pg.get_attribute("#wc-wa", "aria-disabled") == "true", "Caracteres no admitidos: aviso y envío bloqueado")
        pg.fill("[name=n2]", "Juan Bautista Fernández"); pg.wait_for_timeout(300)
        pg.click("#wc-gen"); pg.wait_for_selector("text=generada y guardada", timeout=15000)
        ok(pg.locator("table >> tbody tr").count() == 2 and pg.text_content("#wc-status") == "Generada", "Generar: historial 1 y estado 'generada'")
        ok(pg.input_value("[name=n1]") == "María de los Ángeles", "Conserva los nombres personalizados")
        pg.click("#wc-gen"); pg.wait_for_selector("text=generada y guardada", timeout=15000); pg.wait_for_timeout(300)
        ok(pg.locator("table >> tbody tr").count() == 3, "Regenerar suma al historial sin pisar")
        pg.click("#wc-mark"); pg.wait_for_function("document.querySelector('#wc-status')?.textContent==='Envío confirmado'", timeout=10000)
        ok(True, "Marcar envío confirmado")
        pg.click("[data-kind=ayer]"); pg.wait_for_selector("text=Historial · Ayer se casaron")
        ok("Hoy toca enviarla" in pg.inner_text("[data-kind=ayer]"), "Aviso: hoy toca enviar 'Ayer se casaron'")
        ok(pg.input_value("[name=n1]") == "María de los Ángeles", "Los nombres se mantienen al cambiar de pieza")
        t2 = pg.input_value("#wc-text"); ok(t2.startswith("Buen día, María de los Ángeles y Juan Bautista Fernández 🤍") and "https://g.page/r/Cfdemfq4x3GZEBM/review" in t2, "Mensaje del día siguiente con link de reseñas")
        ok((pg.get_attribute("#wc-wa", "href") or "").startswith("https://wa.me/595981123456?text=Buen%20d%C3%ADa"), "WhatsApp del día siguiente")
        pg.set_input_files("#st-file", "/home/claude/wc/foto_prueba.jpg"); pg.wait_for_selector("#st-canvas"); pg.wait_for_timeout(300)
        pg.fill("#st-zoom", "1.4"); pg.fill("#st-y", "30"); pg.wait_for_timeout(200)
        ok("PD: les preparé una imagen" in pg.input_value("#wc-text"), "Mensaje suma la historia de Instagram")
        with pg.expect_download() as d: pg.click("#st-dl")
        shutil.copy(d.value.path(), "/home/claude/wc/historia.jpg"); im2 = Image.open("/home/claude/wc/historia.jpg")
        ok(im2.size == (1080, 1920) and d.value.suggested_filename.startswith("Historia-"), f"Historia 1080×1920 ({d.value.suggested_filename})")
        ok(pg.input_value("#st-int") == "100", "Filtro editorial al 100 % por defecto")
        px = lambda: pg.evaluate("Array.from(document.querySelector('#st-canvas').getContext('2d').getImageData(540,300,1,1).data).slice(0,3).join(',')")
        a100 = px(); pg.fill("#st-int", "0"); pg.wait_for_timeout(150); a0 = px(); pg.fill("#st-int", "50"); pg.wait_for_timeout(150); a50 = px()
        ok(a100 != a0 and a50 not in (a0, a100) and pg.inner_text("#st-int-v") == "50%", f"Intensidad regulable ({a0} → {a50} → {a100})")
        pg.click("[data-var=ceci]"); pg.wait_for_selector("text=@sofi.gomez · @santi.r")
        with pg.expect_download() as d: pg.click("#st-dl")
        ok(d.value.suggested_filename.startswith("Historia-Ceci-"), "Versión para Ceci con los Instagram de la pareja")
        shutil.copy(d.value.path(), "/home/claude/wc/historia_ceci.jpg")
        pg.screenshot(path="/home/claude/wc/e2e_story.png", full_page=True)
        with pg.expect_download() as d: pg.click("#wc-pdf")
        ok(d.value.suggested_filename.startswith("Ayer-se-casaron-"), "PDF 'Ayer se casaron'")
        pg.click("#wc-gen"); pg.wait_for_selector("text=Ayer se casaron: generada", timeout=15000)
        ok(pg.locator("table >> tbody tr").count() == 2, "Historial propio de la pieza")
        pg.click("[data-kind=hoy]"); pg.wait_for_selector("text=Historial · Hoy es el día")
        ok(pg.input_value("#wc-text").startswith("¡Hoy es el día, María de los Ángeles"), "Mensaje 'Hoy es el día'")
        pg.screenshot(path="/home/claude/wc/e2e_hoy.png", full_page=True)
        # Boda del equipo
        sh(f"""{P} -d pwe -qc "update pwe_weddings set violinist='equipo', violinist_name='Ana' where id='{WID}'" """)
        pg.reload(); pg.get_by_role("tab", name="Tarjetas y cartas").click(); pg.wait_for_selector("#wc-canvas", timeout=30000)
        pg.click("[data-kind=bienvenida]"); pg.wait_for_selector("text=Historial · Bienvenida"); pg.wait_for_timeout(300)
        t3 = pg.input_value("#wc-text")
        ok("Soy Ana y voy a tocar" in t3 and t3.endswith("Ana · Orpheo\nOrpheo, una marca de El Violín de Ceci") and "Orpheo · toca Ana" in pg.text_content(".wc-controls"), "Boda Orpheo: mensaje y firma de Ana · Orpheo")
        pg.screenshot(path="/home/claude/wc/e2e_team.png", full_page=True)
        row = sh(f"""{P} -d pwe -Atc "select partner1||'|'||partner2 from pwe_weddings where id='{WID}'" """).stdout.strip()
        ok(row == "Sofía|Santiago", "La ficha de la pareja no cambió")
        pg.close()
    b.close()
api.terminate(); api.wait(); srv.shutdown()
files = sorted(os.listdir("/tmp/mockstore")) if os.path.isdir("/tmp/mockstore") else []
ok(len(files) == 13 and sum(f.startswith(f"pwe-private__{WID}__bienvenida__") for f in files) == 6 and sum(f.startswith(f"pwe-private__{WID}__ayer__") for f in files) == 5 and any(f.endswith("-historia.jpg") for f in files), f"PNG y PDF subidos a la carpeta privada de la boda ({len(files)})")
print("errores:", errors)
print(f"{sum(res)}/{len(res)} pruebas E2E de tarjeta OK")
