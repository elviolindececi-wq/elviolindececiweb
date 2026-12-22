// Propuesta musical pública (link privado con token). Estilo presentación: azul noche y dorado.
import * as Q from "../quote.js?v=10";
import { fetchContent, contentTypeOf, packagesAsOptions } from "../proposal-content.js?v=4";
import { renderV3 } from "./v3.js?v=7";
import { MONO_D, MONO_W, MONO_H } from "../welcome-card.js?v=12";

const SB = "https://otpuehfoxrlhjskncebz.supabase.co", KEY = "sb_publishable_lSkLpUm7iNYkW0iuf-8u2g_oCL1ya9t";
const app = document.getElementById("app");
const params = new URLSearchParams(location.search), token = params.get("t") || "", preview = params.has("preview");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const paras = (t) => String(t || "").split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
const track = (ev, extra = {}) => { try { window.gtag && window.gtag("event", ev, extra); } catch (e) {} };
const ribbons = (v = 0) => `<div class="pp-ribbons" aria-hidden="true"><svg viewBox="0 0 1440 900" preserveAspectRatio="none">
  <defs><linearGradient id="g${v}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8a5a24"/><stop offset=".45" stop-color="#F3D39C"/><stop offset="1" stop-color="#B9853F"/></linearGradient></defs>
  ${v % 2 ? `<path d="M-40 260 C 120 120, 240 40, 330 -40" stroke="url(#g${v})" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M-30 330 C 160 160, 300 70, 420 -30" stroke="#E3BE85" stroke-width="1.4" fill="none" opacity=".7"/>
     <path d="M1150 960 C 1250 820, 1350 760, 1480 720" stroke="url(#g${v})" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M1050 960 C 1200 780, 1320 700, 1480 660" stroke="#E3BE85" stroke-width="1.4" fill="none" opacity=".6"/>`
  : `<path d="M-40 560 C 60 380, 180 160, 300 -40" stroke="url(#g${v})" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M-20 700 C 120 420, 260 180, 380 -30" stroke="#E3BE85" stroke-width="1.4" fill="none" opacity=".7"/>
     <path d="M1220 960 C 1300 820, 1380 740, 1480 700" stroke="url(#g${v})" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M1120 960 C 1250 760, 1350 660, 1480 620" stroke="#E3BE85" stroke-width="1.4" fill="none" opacity=".6"/>`}
  </svg></div>`;

const SKEY = "sb-otpuehfoxrlhjskncebz-auth-token";
async function ensureSession() {
  try {
    const raw = localStorage.getItem(SKEY); const s = raw && JSON.parse(raw);
    if (!s?.refresh_token || (s.access_token && s.expires_at * 1000 > Date.now() + 30000)) return;
    const r = await fetch(`${SB}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
    if (!r.ok) return;
    const n = await r.json();
    if (n?.access_token) localStorage.setItem(SKEY, JSON.stringify({ ...s, ...n, expires_at: n.expires_at || Math.floor(Date.now() / 1000) + (n.expires_in || 3600) }));
  } catch (e) { /* sin sesión: se ve como cliente */ }
}
function sessionToken() {
  try { const raw = localStorage.getItem(SKEY); const s = raw && JSON.parse(raw); return s?.access_token && s.expires_at * 1000 > Date.now() ? s.access_token : null; } catch (e) { return null; }
}
async function demo(type) {
  const ty = ["boda", "xv", "corporativo"].includes(type) ? type : "boda", at = sessionToken();
  const c = await fetchContent(ty, { url: SB, key: KEY, token: at });
  const day = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(new Date(Date.now() + n * 86400000));
  const q = { event_type: ty, partner1: ty === "boda" ? "Laura" : ty === "xv" ? "Martina" : "Empresa Ejemplo", partner2: ty === "boda" ? "Andrés" : "", event_date: day(285), venue: "Estancia La Fortuna", city: "San Bernardino",
    violinist: "ceci", items: packagesAsOptions(c), discount: 0, currency: "PYG", deposit_pct: 50, valid_until: day(15), status: "sent", pdf_style: "deck", token: "demo" };
  renderV3(q, c, { app, token: "demo", preview: true, track: () => {}, sessionToken: () => true });
}
async function load() {
  if (params.get("demo")) return demo(params.get("demo"));
  if (token.length < 32) return notFound();
  if (preview) await ensureSession();
  const at = sessionToken();
  let q = null;
  const ask = (auth) => fetch(`${SB}/rest/v1/rpc/pwe_quote_public`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json", ...(auth ? { Authorization: "Bearer " + auth } : {}) },
    body: JSON.stringify({ p_token: token, p_count: !preview && !auth }) });
  try {
    let r = await ask(at);
    // Sesión vencida o inválida en este navegador: se reintenta como cliente para no mostrar "no encontramos".
    if (!r.ok && at && (r.status === 401 || r.status === 403)) r = await ask(null);
    if (r.ok) q = await r.json();
    else if (r.status >= 500) return fail();
  } catch (e) { return fail(); }
  if (!q) return preview && !at ? needLogin() : notFound();
  q.token = token;
  const c = await fetchContent(contentTypeOf(q.event_type), { url: SB, key: KEY, token: at });
  renderV3(q, c, { app, token, preview, track, sessionToken });
  track("propuesta_vista", { event_type: q.event_type, violinist: q.violinist });
}
function notFound() {
  app.innerHTML = `<main class="pp-empty"><p class="eyebrow">El violín de Ceci</p><h1>No encontramos esta propuesta.</h1>
    <p>Puede que el link esté incompleto o que la propuesta todavía no esté lista. Escribinos y te la reenviamos.</p>
    <p><a class="btn" href="https://wa.me/${Q.CECI_PHONE}" target="_blank" rel="noopener">Escribir por WhatsApp</a></p></main>`;
}
function needLogin() {
  app.innerHTML = `<main class="pp-empty"><p class="eyebrow">Vista previa</p><h1>Iniciá sesión para ver este borrador.</h1>
    <p>Los borradores solo los ve Ceci. Abrí el panel, entrá con tu cuenta y volvé a tocar “Vista previa”.</p>
    <p><a class="btn" href="../admin/#presupuestos">Ir al panel</a></p></main>`;
}
function fail() { app.innerHTML = `<main class="pp-empty"><h1>No pudimos cargar la propuesta.</h1><p>Revisá tu conexión y volvé a intentar.</p><p><button class="btn" onclick="location.reload()">Reintentar</button></p></main>`; }

function render(q) {
  const team = Q.isTeam(q), ty = Q.evType(q), wed = ty === "boda", xv = ty === "xv", vip = wed && !team;
  const t = Q.totals(q), cur = q.currency || "PYG", opts = Q.optionsOf(q), name = Q.couple(q);
  const until = q.event_date ? Q.daysLeft(q.event_date) : null, left = Q.daysLeft(q.valid_until), expired = left !== null && left < 0 && q.status !== "accepted";
  const count = until === null ? "" : until > 1 ? (wed ? `Faltan ${until} días para su para siempre` : `Faltan ${until} días`) : until === 1 ? "¡Es mañana!" : until === 0 ? "¡Es hoy!" : "";
  const reserve = Q.whatsappReserve(q), ask = Q.whatsappAsk(q);
  const you = xv ? { your: "tu", you: "vos", want: "¿Querés reservar la fecha?" } : { your: "su", you: "ustedes", want: "¿Reservamos la fecha?" };
  document.title = `Propuesta para ${name} · ${team && wed ? "Orpheo" : "El violín de Ceci"}`;
  const lines = [...new Set(opts.map((o) => o.line))];

  app.innerHTML = `
  ${preview || sessionToken() ? `<div class="pp-preview">Vista previa${q.status === "draft" ? " · borrador (el cliente todavía no puede abrirla)" : ""}</div>` : ""}
  <section class="pp-sec pp-cover">${ribbons(0)}<div class="pp-wrap">
    ${team && wed ? "" : `<svg class="pp-mono" viewBox="0 0 ${MONO_W} ${MONO_H}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${MONO_D}"/></svg>`}
    <p class="pp-brandname">${team && wed ? "Orpheo" : "El violín de Ceci"}</p>
    <p class="pp-brandsub">${team && wed ? "UNA MARCA DE EL VIOLÍN DE CECI" : "PRODUCCIONES"}</p>
    <p class="pp-for">${xv ? "Propuesta musical para los XV de" : "Propuesta musical para"}</p>
    <h1 class="pp-client">${esc(name)}</h1>
    <p class="pp-meta">${[q.event_date && Q.fmtDay(q.event_date), q.venue, q.city].filter(Boolean).map(esc).join(" · ")}</p>
    ${count ? `<p class="pp-count">${esc(count)}</p>` : ""}
    ${q.status === "accepted" ? `<p class="pp-count">¡Fecha reservada! Gracias por elegirnos.</p>` : ""}
    <p class="pp-actions center"><a class="btn" href="#experiencias">Ver la propuesta</a><a class="btn ghost" href="${reserve}" target="_blank" rel="noopener" data-ev="propuesta_reservar_top">Reservar la fecha</a></p>
  </div></section>

  <section class="pp-sec alt">${ribbons(1)}<div class="pp-wrap">
    <div class="pp-value">${vip ? `<img class="pp-photo" src="../../assets/home/img/cecilia-lezcano-violinista-bodas-800.webp" alt="Ceci, violinista" width="300" height="300">` : `<img class="pp-photo" src="../../assets/home/img/duo-violin-piano-boda-800.webp" alt="Música en vivo" width="300" height="300">`}
      <div><h2>Propuesta de valor</h2>${paras(q.intro || Q.defaultIntro(q))}<p class="pp-quote" style="color:var(--au);font-family:var(--serif);font-style:italic;font-size:1.25rem">${wed ? "Hacemos que la música cree momentos inolvidables en el día más importante de su vida." : "Hacemos que la música cree momentos inolvidables en cada evento."}</p></div></div>
    <h2 class="pp-title pp-center" style="margin-top:72px">Nuestro proceso de trabajo</h2>
    <div class="pp-steps">${Q.processFor(q).map(([h, d]) => `<div class="pp-step"><i></i><b>${esc(h.toUpperCase())}</b><p>${esc(d)}</p></div>`).join("")}</div>
  </div></section>

  <span id="experiencias"></span>
  ${lines.map((ln, i) => { const L = Q.LINES[ln] || { title: "Experiencias" }, list = opts.filter((o) => o.line === ln);
    return `<section class="pp-sec ${i % 2 ? "alt" : ""}">${ribbons(i + 2)}<div class="pp-wrap pp-center">
      <h2 class="pp-title">${esc(L.title)}${L.sub ? `<small>(${esc(L.sub)})</small>` : ""}${L.badge ? `<span class="pp-line-badge">${esc(L.badge)}</span>` : ""}</h2>
      ${L.tagline ? `<p class="pp-tag">${esc(L.tagline)}</p>` : ""}
      <div class="pp-opts ${list.length === 2 ? "n2" : ""}">${list.map((o) => `<article class="pp-opt ${o.featured ? "rec" : ""}">${o.featured ? `<span class="rec-badge">Recomendada para ${you.you}</span>` : ""}
        <h3>${esc(o.tier || o.label)}</h3><p class="scope">${esc(o.scope)}</p><p class="det">${esc(o.detail)}</p>
        <p class="price">${Q.fmtMoney(o.amount, cur)}</p>${q.deposit_pct ? `<p class="dep">Seña ${q.deposit_pct}%: ${Q.fmtMoney(Q.depositOf(o.amount, q), cur)}</p>` : ""}
        <a class="btn ${o.featured ? "" : "ghost"}" href="${Q.whatsappReserve(q, o)}" target="_blank" rel="noopener" data-ev="propuesta_elegir" data-opt="${esc(o.key)}">Elegir ${esc(o.tier || "esta")}</a></article>`).join("")}</div>
    </div></section>`; }).join("")}

  ${t.items.length ? `<section class="pp-sec ${lines.length % 2 ? "alt" : ""}">${ribbons(5)}<div class="pp-wrap">
    <h2 class="pp-title pp-center">${opts.length ? "Su propuesta a medida" : xv ? "Tu propuesta" : "Su propuesta"}</h2>
    <div class="pp-table">
      ${t.items.map((i) => `<div class="pp-row"><div><b>${esc(i.label)}</b>${i.detail ? `<small>${esc(i.detail)}</small>` : ""}</div><span>${Q.fmtMoney(i.amount, cur)}</span></div>`).join("")}
      ${t.discount ? `<div class="pp-row sub"><div>Subtotal</div><span>${Q.fmtMoney(t.subtotal, cur)}</span></div><div class="pp-row sub"><div>Descuento</div><span>− ${Q.fmtMoney(t.discount, cur)}</span></div>` : ""}
      <div class="pp-row total"><div>Total</div><span>${Q.fmtMoney(t.total, cur)}</span></div>
      ${q.deposit_pct ? `<div class="pp-row dep"><div>Seña para reservar la fecha (${q.deposit_pct}%)</div><span>${Q.fmtMoney(t.deposit, cur)}</span></div><div class="pp-row sub"><div>Saldo</div><span>${Q.fmtMoney(t.balance, cur)}</span></div>` : ""}
    </div></div></section>` : ""}
  ${q.valid_until ? `<p class="pp-valid ${expired ? "late" : ""}" style="padding:0 24px 30px">${expired ? `Esta propuesta venció el ${Q.fmtDay(q.valid_until)}. Escribinos y la actualizamos.` : left === 0 ? "Esta propuesta vence hoy." : `Propuesta válida hasta el ${Q.fmtDay(q.valid_until)} · ${left === 1 ? "queda 1 día" : `quedan ${left} días`}.`}</p>` : ""}

  ${vip ? vipPeek(q, count) : ""}

  <section class="pp-sec alt">${ribbons(1)}<div class="pp-wrap pp-center">
    <h2 class="pp-title">Sonido de última generación</h2><p class="pp-tag">Para una excelente cobertura, tanto en interiores como al aire libre.</p>
    <div class="pp-sound">${Q.SOUND.map(([n, d, c]) => `<div><b>${esc(n)}</b><p>${esc(d)}</p><p>Cantidad: ${c}</p></div>`).join("")}</div>
  </div></section>

  ${wed ? `<section class="pp-sec">${ribbons(0)}<div class="pp-wrap pp-center">
    <h2 class="pp-title">Catálogo de repertorio</h2><p class="pp-tag">En @elviolindececi buscamos que el setlist de cada boda sea único y personalizado.</p>
    <div class="pp-rep">${Q.REPERTOIRE.map(([m, l]) => `<div><h3>${esc(m)}</h3><ul>${l.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>`).join("")}</div>
    <p class="pp-note">Los temas son solo referenciales: el repertorio final se arma con ustedes.</p>
  </div></section>` : ""}

  <section class="pp-sec alt">${ribbons(3)}<div class="pp-wrap">
    <h2 class="pp-title pp-center">Importante</h2>
    <ul class="pp-imp">${Q.notesList(q).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
  </div></section>

  <section class="pp-sec">${ribbons(2)}<div class="pp-wrap">
    <h2 class="pp-title pp-center">Testimonio de clientes</h2>
    <div class="pp-tests">${Q.TESTIMONIALS.map(([h, p, n]) => `<article class="pp-test"><h3>“${esc(h)}”</h3><p>${esc(p)}</p><b>${esc(n)}</b></article>`).join("")}</div>
  </div></section>

  <section class="pp-sec pp-final">${ribbons(0)}<div class="pp-wrap">
    <h2 class="pp-title">${xv ? "¿Querés escucharme en vivo?" : wed ? "¿Qué nivel de experiencia desean crear?" : "Hagamos inolvidable su evento"}</h2>
    <p>${vip ? "Ceci toca en una sola boda por día: cuando una fecha se reserva, deja de estar disponible. La fecha se confirma con la seña." : `La fecha se confirma con la firma del contrato y la seña. ${xv ? "Escribinos y te respondemos personalmente." : "Escribinos y les respondemos personalmente."}`}</p>
    <p class="pp-actions center"><a class="btn" href="${reserve}" target="_blank" rel="noopener" data-ev="propuesta_reservar_final">${you.want === "¿Querés reservar la fecha?" ? "Quiero reservar la fecha" : "Queremos reservar la fecha"}</a>
      <a class="btn ghost" href="${ask}" target="_blank" rel="noopener" data-ev="propuesta_consulta">Tengo una consulta</a>
      <button class="btn ghost" id="pdf" type="button">Descargar PDF</button></p>
    <p class="pp-contact">${Q.PHONES}<br><a href="mailto:${Q.EMAIL}">${Q.EMAIL}</a> · <a href="https://www.instagram.com/elviolindececi/" target="_blank" rel="noopener">@elviolindececi</a></p>
  </div></section>
  <footer class="pp-foot">${team && wed ? "Orpheo · una marca de El Violín de Ceci" : "El violín de Ceci · Producciones"} · <a href="../../">elviolindececi.com</a></footer>`;

  document.querySelectorAll("[data-ev]").forEach((a) => a.addEventListener("click", () => track(a.dataset.ev, a.dataset.opt ? { option: a.dataset.opt } : {})));
  document.getElementById("pdf").onclick = async (e) => {
    const b = e.currentTarget, old = b.textContent; b.disabled = true; b.textContent = "Preparando…";
    try { const blob = await Q.quotePdf(q, { url: Q.QUOTE_URL + token }); const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = Q.pdfName(q); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); track("propuesta_pdf"); b.textContent = old; }
    catch (err) { b.textContent = "No se pudo crear el PDF"; setTimeout(() => (b.textContent = old), 3000); }
    finally { b.disabled = false; }
  };
}

// Primicia personalizada de Novios de Ceci (solo bodas con Ceci)
function vipPeek(q, count) {
  const names = Q.couple(q), date = q.event_date ? Q.fmtDay(q.event_date) : "Su fecha";
  return `<section class="pp-sec">${ribbons(4)}<div class="pp-wrap">
      <p class="eyebrow pp-center">Una primicia</p>
      <h2 class="pp-title pp-center">Así se va a ver su espacio Novios de Ceci.</h2>
      <p class="pp-tag pp-center">Al reservar, se abre su espacio privado. Esto es lo que los espera, con sus nombres.</p>
      <div class="pp-cards">
        <article class="pp-card"><div class="mock-portal"><span class="mk-eyebrow">Novios de Ceci · Mi boda</span><b>${esc(names)}</b><small>${esc(date)}</small>${count ? `<em>${esc(count)}</em>` : ""}</div>
          <h3>Su espacio privado</h3><p>Todo lo de su boda en un solo lugar, con la cuenta regresiva a su gran día.</p></article>
        <article class="pp-card"><div class="mock-list"><div><span>Entrada de la novia</span><b>Canon in D</b><i>Propuesta de Ceci</i></div><div><span>Salida de los novios</span><b>A Thousand Years</b><i>Elegida</i></div><div><span>Primer baile</span><b>¿Cuál sueñan?</b><i>A definir</i></div></div>
          <h3>Su banda sonora, canción por canción</h3><p>Proponen sus canciones, Ceci sugiere y aprueba la versión final de cada momento.</p></article>
        <article class="pp-card"><div class="mock-letter"><p>${esc(q.partner1 || "")}${q.partner2 ? " y " + esc(q.partner2) : ""}:</p><span></span><span></span><span class="s"></span><span></span><div class="lock">Se abre al reservar</div></div>
          <h3>Una carta de Ceci para ustedes</h3><p>Escrita para su historia: es lo primero que leen al entrar.</p></article>
        <article class="pp-card"><div class="mock-piece"><small>NOVIOS DE CECI · EL VIOLÍN DE CECI</small><b>Hoy es el día.</b><i>El comienzo de todos sus para siempre.</i></div>
          <h3>El gran día</h3><p>La mañana de la boda les llegan unas palabras para leer antes de empezar.</p></article>
        <article class="pp-card"><div class="mock-story"><small>RECIÉN CASADOS</small><b>La bridal era</b><i>terminó.</i><span>${esc(names)}</span></div>
          <h3>El día después</h3><p>Una carta y una historia lista para Instagram: “Fuimos Novios de Ceci”.</p></article>
        <article class="pp-card gift"><img src="../img/guia-completa-portada.jpg" alt="Portada de la guía Nos comprometimos, ¿y ahora qué?" loading="lazy" width="440" height="621">
          <h3>Regalo: la guía completa</h3><p>“Nos comprometimos, ¿y ahora qué?”: la guía de Ceci para organizar la boda paso a paso.</p></article>
      </div></div></section>`;
}

load();
