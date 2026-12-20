// Propuesta musical pública (link privado con token). Muestra la inversión y una primicia de Novios VIP.
import * as Q from "../quote.js?v=1";

const SB = "https://otpuehfoxrlhjskncebz.supabase.co", KEY = "sb_publishable_lSkLpUm7iNYkW0iuf-8u2g_oCL1ya9t";
const app = document.getElementById("app");
const params = new URLSearchParams(location.search), token = params.get("t") || "", preview = params.has("preview");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const paras = (t) => String(t || "").split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
const track = (ev, extra = {}) => { try { window.gtag && window.gtag("event", ev, extra); } catch (e) {} };

// Si Ceci tiene la sesión abierta en este navegador, ve también borradores y sus visitas no cuentan.
function sessionToken() {
  try { const raw = localStorage.getItem("sb-otpuehfoxrlhjskncebz-auth-token"); const s = raw && JSON.parse(raw); return s?.access_token && s.expires_at * 1000 > Date.now() ? s.access_token : null; } catch (e) { return null; }
}

async function load() {
  if (token.length < 32) return notFound();
  const at = sessionToken();
  let q = null;
  try {
    const r = await fetch(`${SB}/rest/v1/rpc/pwe_quote_public`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json", ...(at ? { Authorization: "Bearer " + at } : {}) },
      body: JSON.stringify({ p_token: token, p_count: !preview && !at }) });
    if (r.ok) q = await r.json();
  } catch (e) { return fail(); }
  if (!q) return notFound();
  q.token = token;
  render(q);
  track("propuesta_vista", { violinist: q.violinist });
}
function notFound() {
  app.innerHTML = `<main class="pp-empty"><p class="eyebrow">El Violín de Ceci</p><h1>No encontramos esta propuesta.</h1>
    <p>Puede que el link esté incompleto o que la propuesta todavía no esté lista. Escribinos y te la reenviamos.</p>
    <p><a class="btn" href="https://wa.me/${Q.CECI_PHONE}" target="_blank" rel="noopener">Escribir por WhatsApp</a></p></main>`;
}
function fail() { app.innerHTML = `<main class="pp-empty"><h1>No pudimos cargar la propuesta.</h1><p>Revisá tu conexión y volvé a intentar.</p><p><button class="btn" onclick="location.reload()">Reintentar</button></p></main>`; }

function daysTo(d) { return d ? Q.daysLeft(d) : null; }

function render(q) {
  const team = Q.isTeam(q), t = Q.totals(q), cur = q.currency || "PYG", names = Q.couple(q), V = Q.playerName(q);
  const until = daysTo(q.event_date), left = Q.daysLeft(q.valid_until), expired = left !== null && left < 0 && q.status !== "accepted";
  const count = until === null ? "" : until > 1 ? `Faltan ${until} días para su para siempre` : until === 1 ? "Mañana es el gran día" : until === 0 ? "Hoy es el gran día" : "";
  const brand = team ? `<span class="pp-brand">Orpheo<small>una marca de El Violín de Ceci</small></span>` : `<a class="pp-brand" href="../../">El Violín de Ceci</a>`;
  const reserve = Q.whatsappReserve(q), ask = Q.whatsappAsk(q);
  document.title = `Propuesta para ${names} · ${team ? "Orpheo" : "El Violín de Ceci"}`;

  app.innerHTML = `
  ${preview || sessionToken() ? `<div class="pp-preview">Vista previa${q.status === "draft" ? " · borrador (la pareja todavía no puede abrirla)" : ""}</div>` : ""}
  <header class="pp-top">${brand}<a class="pp-top-cta" href="${reserve}" target="_blank" rel="noopener" data-ev="propuesta_reservar_top">Reservar mi fecha</a></header>

  <section class="pp-hero">
    <div class="pp-hero-art" role="img" aria-label="Novios bajo el velo el día de su boda"><a class="photo-credit" href="https://www.instagram.com/javiverafotografia/" target="_blank" rel="noopener">Foto: @javiverafotografia</a></div>
    <div class="pp-hero-copy">
      <p class="eyebrow">${team ? "Orpheo · Propuesta musical" : "Propuesta musical · Novios VIP"}</p>
      <h1>La banda sonora<br>de su boda.</h1>
      <p class="pp-names">${esc(names)}</p>
      <p class="pp-meta">${[q.event_date && Q.fmtDay(q.event_date), q.venue, q.city].filter(Boolean).map(esc).join(" · ")}</p>
      ${count ? `<p class="pp-count">${esc(count)}</p>` : ""}
      ${q.status === "accepted" ? `<p class="msg ok" style="margin-top:18px">¡Su fecha está reservada! Pronto les llega el acceso a su espacio privado.</p>` : ""}
      <p class="pp-actions"><a class="btn" href="#inversion">Ver la propuesta</a><a class="btn ghost" href="${reserve}" target="_blank" rel="noopener" data-ev="propuesta_reservar_hero">Reservar mi fecha</a></p>
    </div>
  </section>

  <section class="pp-letter">
    <p class="eyebrow">${team ? "Para ustedes" : "Una carta de Ceci"}</p>
    <div class="pp-letter-body">${paras(q.intro || Q.defaultIntro(q))}</div>
    <p class="pp-sign">${team ? `${esc(V)} · Orpheo` : "Ceci"}</p>
  </section>

  <section class="pp-invest" id="inversion">
    <div class="pp-wrap">
      <p class="eyebrow">Su propuesta${q.package_name ? " · " + esc(q.package_name) : ""}</p>
      <h2>La inversión</h2>
      <div class="pp-table">
        ${t.items.map((i) => `<div class="pp-row"><div><b>${esc(i.label)}</b>${i.detail ? `<small>${esc(i.detail)}</small>` : ""}</div><span>${Q.fmtMoney(i.amount, cur)}</span></div>`).join("")}
        ${t.discount ? `<div class="pp-row sub"><div>Subtotal</div><span>${Q.fmtMoney(t.subtotal, cur)}</span></div><div class="pp-row sub"><div>Descuento</div><span>− ${Q.fmtMoney(t.discount, cur)}</span></div>` : ""}
        <div class="pp-row total"><div>Total</div><span>${Q.fmtMoney(t.total, cur)}</span></div>
        ${q.deposit_pct ? `<div class="pp-row dep"><div>Seña para reservar la fecha (${q.deposit_pct} %)</div><span>${Q.fmtMoney(t.deposit, cur)}</span></div>
        <div class="pp-row sub"><div>Saldo, antes de la boda</div><span>${Q.fmtMoney(t.balance, cur)}</span></div>` : ""}
      </div>
      ${q.valid_until ? `<p class="pp-valid ${expired ? "late" : ""}">${expired ? `Esta propuesta venció el ${Q.fmtDay(q.valid_until)}. Escribinos y la actualizamos.` : left === 0 ? "Esta propuesta vence hoy." : `Propuesta válida hasta el ${Q.fmtDay(q.valid_until)} · ${left === 1 ? "queda 1 día" : `quedan ${left} días`}.`}</p>` : ""}
      ${q.notes || Q.DEFAULT_NOTES ? `<p class="pp-notes">${esc(q.notes || Q.DEFAULT_NOTES)}</p>` : ""}
    </div>
  </section>

  ${team ? teamPeek(q) : vipPeek(q, count)}

  <section class="pp-includes"><div class="pp-wrap">
    <p class="eyebrow">${team ? "Así trabajamos" : "Qué incluye ser Novios VIP"}</p>
    <ul>${Q.includes(q).map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
  </div></section>

  <section class="pp-final">
    <p class="eyebrow">${team ? "Orpheo" : "Una sola boda por día"}</p>
    <h2>${team ? "Reservemos su fecha." : "Ceci toca en una sola boda por día."}</h2>
    <p>${team ? "La fecha se confirma con la seña. Si tienen dudas, escribinos: respondemos personalmente." : `Cuando una fecha se reserva, deja de estar disponible.${q.event_date ? ` Para asegurar el ${Q.fmtDay(q.event_date)}, la fecha se confirma con la seña.` : ""}`}</p>
    <p class="pp-actions center"><a class="btn light" href="${reserve}" target="_blank" rel="noopener" data-ev="propuesta_reservar_final">Quiero reservar mi fecha</a>
      <a class="btn ghost light" href="${ask}" target="_blank" rel="noopener" data-ev="propuesta_consulta">Tengo una consulta</a>
      <button class="btn ghost light" id="pdf" type="button">Descargar PDF</button></p>
  </section>
  <footer class="pp-foot">${team ? "Orpheo · una marca de El Violín de Ceci" : "El Violín de Ceci · Cecilia Lezcano"} · WhatsApp +595 985 689454 · <a href="../../">elviolindececi.com</a></footer>`;

  document.querySelectorAll("[data-ev]").forEach((a) => a.addEventListener("click", () => track(a.dataset.ev)));
  document.getElementById("pdf").onclick = async (e) => {
    const b = e.currentTarget, old = b.textContent; b.disabled = true; b.textContent = "Preparando…";
    try { const blob = await Q.quotePdf(q, { url: Q.QUOTE_URL + token }); const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = Q.pdfName(q); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); track("propuesta_pdf"); }
    catch (err) { b.textContent = "No se pudo crear el PDF"; setTimeout(() => (b.textContent = old), 3000); return; }
    finally { b.disabled = false; }
    b.textContent = old;
  };
}

// Primicia personalizada de la experiencia Novios VIP
function vipPeek(q, count) {
  const names = Q.couple(q), date = q.event_date ? Q.fmtDay(q.event_date) : "Su fecha";
  return `<section class="pp-peek">
    <div class="pp-wrap">
      <p class="eyebrow">Una primicia</p>
      <h2>Así se va a ver su espacio Novios VIP.</h2>
      <p class="pp-lead">Al reservar, se abre su espacio privado. Esto es lo que los espera, con sus nombres.</p>
      <div class="pp-cards">
        <article class="pp-card dark">
          <div class="mock-portal"><span class="mk-eyebrow">Novios VIP · Mi boda</span><b>${esc(names)}</b><small>${esc(date)}</small>${count ? `<em>${esc(count)}</em>` : ""}</div>
          <h3>Su espacio privado</h3><p>Todo lo de su boda en un solo lugar, con la cuenta regresiva a su gran día.</p>
        </article>
        <article class="pp-card">
          <div class="mock-list"><div><span>Entrada de la novia</span><b>Canon in D</b><i>Propuesta de Ceci</i></div><div><span>Salida de los novios</span><b>A Thousand Years</b><i>Elegida</i></div><div><span>Primer baile</span><b>¿Cuál sueñan?</b><i class="pend">A definir</i></div></div>
          <h3>Su banda sonora, canción por canción</h3><p>Proponen sus canciones, Ceci sugiere y aprueba la versión final de cada momento.</p>
        </article>
        <article class="pp-card">
          <div class="mock-letter"><p>${esc(q.partner1 || "")}${q.partner2 ? " y " + esc(q.partner2) : ""}:</p><span></span><span></span><span class="s"></span><span></span><div class="lock">Se abre al reservar</div></div>
          <h3>Una carta de Ceci para ustedes</h3><p>Escrita para su historia: es lo primero que leen al entrar.</p>
        </article>
        <article class="pp-card">
          <div class="mock-piece"><small>NOVIOS VIP · EL VIOLÍN DE CECI</small><b>Hoy es el día.</b><i>El comienzo de todos sus para siempre.</i></div>
          <h3>El gran día</h3><p>La mañana de la boda les llegan unas palabras para leer antes de empezar.</p>
        </article>
        <article class="pp-card">
          <div class="mock-story"><small>RECIÉN CASADOS</small><b>La bridal era</b><i>terminó.</i><span>${esc(names)}</span></div>
          <h3>El día después</h3><p>Una carta y una historia lista para Instagram: “Fuimos Novios VIP”.</p>
        </article>
        <article class="pp-card gift">
          <img src="../img/guia-completa-portada.jpg" alt="Portada de la guía Nos comprometimos, ¿y ahora qué?" loading="lazy" width="440" height="621">
          <h3>Regalo: la guía completa</h3><p>“Nos comprometimos, ¿y ahora qué?”: la guía de Ceci para organizar la boda paso a paso.</p>
        </article>
      </div>
    </div>
  </section>`;
}
function teamPeek(q) {
  const names = Q.couple(q), V = Q.playerName(q);
  return `<section class="pp-peek">
    <div class="pp-wrap">
      <p class="eyebrow">Cómo vamos a trabajar</p>
      <h2>Su banda sonora, armada juntos.</h2>
      <p class="pp-lead">Al reservar, se abre su espacio privado para diseñar la música de cada momento con ${esc(V)}.</p>
      <div class="pp-cards two">
        <article class="pp-card">
          <div class="mock-list"><div><span>Entrada de la novia</span><b>Canon in D</b><i>Propuesta</i></div><div><span>Salida de los novios</span><b>A Thousand Years</b><i>Elegida</i></div><div><span>Primer baile</span><b>¿Cuál sueñan?</b><i class="pend">A definir</i></div></div>
          <h3>Canción por canción</h3><p>Proponen sus canciones y las definimos juntos, momento por momento.</p>
        </article>
        <article class="pp-card">
          <div class="mock-portal light"><span class="mk-eyebrow">Ficha musical</span><b>${esc(names)}</b><small>Música en vivo: ${esc(V)} · Orpheo</small></div>
          <h3>Ficha para su wedding planner</h3><p>Todo el repertorio y el protocolo de entradas, listo para compartir.</p>
        </article>
      </div>
    </div>
  </section>`;
}

load();
