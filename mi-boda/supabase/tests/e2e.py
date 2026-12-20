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

out = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    import os
    # ---- Ceci: crear boda
    a = page_for(b, "ceci")
    a.goto("http://127.0.0.1:8097/mi-boda/admin/"); a.wait_for_selector("text=Todavía no hay bodas")
    a.screenshot(path="s_admin_empty.png")
    a.click("#new"); a.wait_for_selector("#wf")
    a.fill("[name=partner1]", "Sofía"); a.fill("[name=partner2]", "Santiago")
    a.fill("[name=date]", "2027-10-23"); a.fill("[name=time]", "18:30")
    a.select_option("[name=status]", "confirmed"); a.fill("[name=venue]", "Iglesia de la Encarnación"); a.fill("[name=city]", "Asunción")
    a.check("input[value=ceremonia_religiosa]"); a.check("input[value=primer_baile]"); a.check("input[value=dedicatoria]"); a.fill("[name=package_name]", "Signature · Ceremonia y primer baile"); a.fill("[name=total_fee]", "5.000.000"); out["saldo_form"] = a.inner_text("[data-saldo]")
    a.screenshot(path="s_admin_form.png")
    a.click("#wf button[type=submit]"); a.wait_for_selector("text=tareas del journey")
    a.wait_for_selector("text=Listas para enviar", timeout=30000); out["auto_piezas"] = a.locator("text=Listas para enviar").first.inner_text()
    a.screenshot(path="s_admin_detail.png")
    a.click("[data-tab=pagos]"); a.wait_for_selector("#pf"); a.fill("#pf [name=amount]", "1.500.000"); a.click("#pf button[type=submit]"); a.wait_for_selector("text=Pago registrado")
    out["pagos_admin"] = a.inner_text(".fees-dl")
    a.screenshot(path="s_admin_pagos.png", full_page=True)
    a.click("[data-tab=acceso]"); a.wait_for_selector("#if")
    a.fill("#if [name=email]", "Sofia@Ejemplo.com"); a.click("#if button[type=submit]"); a.wait_for_selector("text=ya puede entrar"); a.click("#im details summary"); a.wait_for_selector("#lnk")
    link = a.input_value("#lnk"); out["link"] = link
    a.screenshot(path="s_admin_invite.png", full_page=True)
    a.click("[data-tab=tareas]"); a.wait_for_selector("#tf"); a.click("button.chk >> nth=0"); a.wait_for_selector("text=Journey · 10%"); out["admin_toggle"]="ok"; a.click("button.chk >> nth=0"); a.wait_for_selector("text=Journey · 0%"); a.screenshot(path="s_admin_tasks.png", full_page=True)
    # ---- Sofía: abre el enlace
    s = page_for(b, "sofia")
    s.goto(link.replace("http://127.0.0.1:8097", "http://127.0.0.1:8097")); s.wait_for_selector("text=Y así comienza nuestra historia.")
    s.screenshot(path="s_couple_welcome.png", full_page=True)
    s.click("#go"); s.wait_for_selector("#ans")
    s.fill("#ans", "Nos conocimos en la facultad, en una clase de música."); s.wait_for_selector("text=Guardado como borrador", timeout=5000)
    s.screenshot(path="s_couple_q1.png")
    for i in range(1, 8):
        s.click("#next"); s.wait_for_selector(f"text=Pregunta {i+1} de 8"); s.fill("#ans", f"Respuesta de prueba {i+1}")
    s.click("#next"); s.wait_for_selector("text=Revisar y enviar")
    s.screenshot(path="s_couple_review.png", full_page=True)
    s.click("#send"); s.wait_for_selector("text=Enviado a Ceci")
    s.goto("http://127.0.0.1:8097/mi-boda/#inicio"); s.wait_for_selector(".hero")
    out["botones_tarea_pareja"] = s.locator(".tasks button.chk").count()
    out["honorarios"] = s.locator(".card", has_text="Saldo pendiente").inner_text()
    s.screenshot(path="s_couple_home.png", full_page=True)
    out["home_text"] = s.inner_text(".hero")
    out["progress"] = s.inner_text(".card .muted")
    # ---- Banda sonora: la pareja propone, Ceci revisa y aprueba
    s.goto("http://127.0.0.1:8097/mi-boda/#banda-sonora"); s.wait_for_selector(".moment")
    out["momentos"] = s.locator(".moment h3").all_inner_texts()
    s.locator(".protocol summary").click(); out["protocolo"] = s.locator(".protocol li").count()
    out["tips_novia"] = s.locator(".moment", has_text="Entrada de la novia").locator(".tips li").count()
    card = s.locator(".moment", has_text="Entrada de la novia")
    card.locator("[data-add]").click(); card.locator("[name=title]").fill("A Thousand Years"); card.locator("[name=artist]").fill("Christina Perri")
    card.locator("[name=link]").fill("https://youtu.be/rtOvBOTyX00"); card.locator(".song-form button[type=submit]").click()
    s.wait_for_selector(".moment:has-text('Entrada de la novia') .song")
    card = s.locator(".moment", has_text="Entrada de la novia")
    card.locator(".comments summary").click(); card.locator(".cmt-form input").fill("¡La soñamos así!"); card.locator(".cmt-form button").click()
    s.wait_for_selector("text=¡La soñamos así!")
    s.locator(".moment", has_text="Entrada de la novia").locator("[data-review]").click()
    s.wait_for_selector(".moment:has-text('Entrada de la novia') .mstatus.review")
    s.screenshot(path="s_couple_soundtrack.png", full_page=True)
    a.goto(a.url); a.click("[data-tab=banda]"); a.wait_for_selector(".moment")
    card = a.locator(".moment", has_text="Entrada de la novia")
    card.locator("[data-add]").click(); card.locator("[name=title]").fill("Canon in D"); card.locator("[name=artist]").fill("Pachelbel"); card.locator(".song-form [name=note]").fill("Alternativa más solemne para la iglesia")
    card.locator(".song-form button[type=submit]").click(); a.wait_for_selector("text=Canon in D")
    card = a.locator(".moment", has_text="Entrada de la novia")
    card.locator(".song", has_text="A Thousand Years").locator("[data-act=choose]").click(); a.wait_for_selector(".song.chosen")
    card = a.locator(".moment", has_text="Entrada de la novia")
    card.locator(".note-box summary").click(); card.locator(".note-form textarea").fill("Para la iglesia sugiero entrar con Canon y terminar con A Thousand Years."); card.locator(".note-form button").click(); a.wait_for_selector("text=Guardada")
    card.locator("[data-approve]").click(); a.wait_for_selector(".moment:has-text('Entrada de la novia') .mstatus.approved")
    a.screenshot(path="s_admin_soundtrack.png", full_page=True)
    s.goto("http://127.0.0.1:8097/mi-boda/#inicio"); s.goto("http://127.0.0.1:8097/mi-boda/#banda-sonora"); s.reload(); s.wait_for_selector(".ceci-note")
    out["pareja_ve"] = s.locator(".moment", has_text="Entrada de la novia").inner_text()[:300]
    out["sin_boton_agregar_aprobado"] = s.locator(".moment", has_text="Entrada de la novia").locator("[data-add]").count()
    out["upsell"] = s.locator(".upsell input[name=extra]").count()
    s.goto("http://127.0.0.1:8097/mi-boda/#ficha"); s.wait_for_selector("#pf")
    s.fill("#pf [name=name]", "Lucía Benítez"); s.fill("#pf [name=phone]", "+595 981 000 000"); s.fill("#pf [name=email]", "lucia@planner.com"); s.click("#pf button[type=submit]")
    s.wait_for_selector(".ficha-dl >> text=Lucía Benítez")
    out["ficha_wa"] = s.get_attribute("#sh-wa", "href")[:60]
    out["ficha_sin_honorarios"] = "5.000.000" not in s.inner_text(".ficha")
    s.screenshot(path="s_couple_ficha.png", full_page=True)
    m2 = page_for(b, "sofia", mobile=True); m2.goto("http://127.0.0.1:8097/mi-boda/#banda-sonora"); m2.wait_for_selector(".ceci-note"); m2.screenshot(path="s_mobile_soundtrack.png", full_page=True)
    s.goto("http://127.0.0.1:8097/mi-boda/#journey"); s.wait_for_selector(".journey"); s.screenshot(path="s_couple_journey.png", full_page=True)
    # reuso del enlace por otra persona
    o = page_for(b, "otro")
    o.goto(link); o.wait_for_selector("text=Este espacio se habilita al reservar")
    out["otro"] = o.inner_text(".vip-hero-copy")[:200]
    # Acceso con Google: Ceci habilita el Gmail y la persona entra sin enlace
    a.click("[data-tab=acceso]"); a.wait_for_selector("#if")
    a.fill("#if [name=email]", "otro@ejemplo.com"); a.click("#if button[type=submit]"); a.wait_for_selector("text=ya puede entrar")
    a.screenshot(path="s_admin_access.png", full_page=True)
    o.goto("http://127.0.0.1:8097/mi-boda/"); o.wait_for_selector("text=Y así comienza nuestra historia.")
    out["google_claim"] = "ok"
    # móvil
    m = page_for(b, "sofia", mobile=True)
    m.goto("http://127.0.0.1:8097/mi-boda/#inicio"); m.wait_for_selector(".hero"); m.screenshot(path="s_mobile_home.png", full_page=True)
    m.goto("http://127.0.0.1:8097/mi-boda/#historia"); m.wait_for_selector(".q-review"); m.screenshot(path="s_mobile_q.png", full_page=True)
    # Ceci ve el cuestionario
    a.goto(a.url); a.click("[data-tab=historia]"); a.wait_for_selector(".q-review"); a.screenshot(path="s_admin_q.png", full_page=True)
    out["admin_q"] = a.inner_text("#tab")[:200]
    # sin sesión
    n = b.new_context().new_page(); n.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(status=200, body=BUNDLE, headers={"content-type": "application/javascript"}))
    n.route("https://fonts.googleapis.com/**", lambda r: r.abort())
    n.goto("http://127.0.0.1:8097/mi-boda/?invitacion=abc"); n.wait_for_selector("#g-login"); n.screenshot(path="s_login.png")
    b.close()
api.terminate(); srv.shutdown()
print(json.dumps(out, ensure_ascii=False, indent=1)); print("ERRORS:", errors)
