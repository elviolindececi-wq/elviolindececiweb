// Propuesta pública en estilo beige (el diseño clásico de Novios de Ceci). La carga propuesta.js cuando el presupuesto tiene pdf_style = "beige".
import * as Q from "../quote.js?v=10";
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function renderBeige(q, { app, token, preview, paras, track, sessionToken }) {
  const team = Q.isTeam(q), t = Q.totals(q), opts = Q.optionsOf(q), cur = q.currency || "PYG", names = Q.couple(q), V = Q.playerName(q), ty = Q.evType(q), wed = ty === "boda", xv = ty === "xv", orph = team && wed;
  const until = q.event_date ? Q.daysLeft(q.event_date) : null, left = Q.daysLeft(q.valid_until), expired = left !== null && left < 0 && q.status !== "accepted";
  const count = until === null ? "" : until > 1 ? (wed ? `Faltan ${until} días para su para siempre` : `Faltan ${until} días`) : until === 1 ? "Mañana es el gran día" : until === 0 ? "Hoy es el gran día" : "";
  const brand = orph ? `<span class="pp-brand">Orpheo<small>una marca de El Violín de Ceci</small></span>` : `<a class="pp-brand" href="../../">El Violín de Ceci</a>`;
  const reserve = Q.whatsappReserve(q), ask = Q.whatsappAsk(q);
  document.title = `Propuesta para ${names} · ${orph ? "Orpheo" : "El Violín de Ceci"}`;

  app.innerHTML = `
  ${preview || sessionToken() ? `<div class="pp-preview">Vista previa${q.status === "draft" ? " · borrador (la pareja todavía no puede abrirla)" : ""}</div>` : ""}
  <header class="pp-top">${brand}<a class="pp-top-cta" href="${reserve}" target="_blank" rel="noopener" data-ev="propuesta_reservar_top">Reservar mi fecha</a></header>

  <section class="pp-hero">
    ${wed ? `<div class="pp-hero-art" role="img" aria-label="Novios bajo el velo el día de su boda"><a class="photo-credit" href="https://www.instagram.com/javiverafotografia/" target="_blank" rel="noopener">Foto: @javiverafotografia</a></div>` : `<div class="pp-hero-art" role="img" aria-label="Violinista tocando en vivo" style="background-image:url(../img/propuesta/ceci-violin.jpg);background-position:center 30%"></div>`}
    <div class="pp-hero-copy">
      <p class="eyebrow">${orph ? "Orpheo · Propuesta musical" : wed ? "Propuesta musical · Novios de Ceci" : "El Violín de Ceci · Propuesta musical"}</p>
      <h1>La banda sonora<br>${wed ? "de su boda." : xv ? "de tus XV." : "de su evento."}</h1>
      <p class="pp-names">${esc(names)}</p>
      <p class="pp-meta">${[q.event_date && Q.fmtDay(q.event_date), q.venue, q.city].filter(Boolean).map(esc).join(" · ")}</p>
      ${count ? `<p class="pp-count">${esc(count)}</p>` : ""}
      ${q.status === "accepted" ? `<p class="msg ok" style="margin-top:18px">${wed ? "¡Su fecha está reservada! Pronto les llega el acceso a su espacio privado." : "¡Fecha reservada! Gracias por elegirnos."}</p>` : ""}
      <p class="pp-actions"><a class="btn" href="#inversion">Ver la propuesta</a><a class="btn ghost" href="${reserve}" target="_blank" rel="noopener" data-ev="propuesta_reservar_hero">Reservar mi fecha</a></p>
    </div>
  </section>

  <section class="pp-letter">
    <p class="eyebrow">${team ? (xv ? "Para vos" : "Para ustedes") : "Una carta de Ceci"}</p>
    <div class="pp-letter-body">${paras(q.intro || Q.defaultIntro(q))}</div>
    <p class="pp-sign">${team ? `${esc(V)} · ${orph ? "Orpheo" : "El Violín de Ceci"}` : "Ceci"}</p>
  </section>

  <section class="pp-invest" id="inversion">
    <div class="pp-wrap">
      <p class="eyebrow">${xv ? "Tu propuesta" : "Su propuesta"}</p>
      <h2>La inversión</h2>
      ${opts.length ? `<div class="pp-table">${opts.map((o) => `<div class="pp-row"><div>${o.featured ? `<em class="pp-rec">Recomendada para ${xv ? "vos" : "ustedes"}</em>` : ""}<b>${esc(Q.optionLabel(o))}</b><small>${esc([o.scope, o.detail].filter(Boolean).join(". "))}</small>${q.deposit_pct ? `<small class="pp-dep">Seña ${q.deposit_pct} %: ${Q.fmtMoney(Q.depositOf(o.amount, q), cur)}</small>` : ""}<a class="pp-pick" href="${Q.whatsappReserve(q, o)}" target="_blank" rel="noopener" data-ev="propuesta_elegir">Elegir esta experiencia →</a></div><span>${Q.fmtMoney(o.amount, cur)}</span></div>`).join("")}</div>` : ""}
      ${t.items.length ? `${opts.length ? `<h3 class="pp-sub">Además, a medida</h3>` : ""}<div class="pp-table">
        ${t.items.map((i) => `<div class="pp-row"><div><b>${esc(i.label)}</b>${i.detail ? `<small>${esc(i.detail)}</small>` : ""}</div><span>${Q.fmtMoney(i.amount, cur)}</span></div>`).join("")}
        ${t.discount ? `<div class="pp-row sub"><div>Subtotal</div><span>${Q.fmtMoney(t.subtotal, cur)}</span></div><div class="pp-row sub"><div>Descuento</div><span>− ${Q.fmtMoney(t.discount, cur)}</span></div>` : ""}
        <div class="pp-row total"><div>Total</div><span>${Q.fmtMoney(t.total, cur)}</span></div>
        ${q.deposit_pct ? `<div class="pp-row dep"><div>Seña para reservar la fecha (${q.deposit_pct} %)</div><span>${Q.fmtMoney(t.deposit, cur)}</span></div>
        <div class="pp-row sub"><div>Saldo</div><span>${Q.fmtMoney(t.balance, cur)}</span></div>` : ""}
      </div>` : ""}
      ${q.valid_until ? `<p class="pp-valid ${expired ? "late" : ""}">${expired ? `Esta propuesta venció el ${Q.fmtDay(q.valid_until)}. Escribinos y la actualizamos.` : left === 0 ? "Esta propuesta vence hoy." : `Propuesta válida hasta el ${Q.fmtDay(q.valid_until)} · ${left === 1 ? "queda 1 día" : `quedan ${left} días`}.`}</p>` : ""}
      ${Q.obsList(q).length ? `<div class="pp-obs"><h3>Observaciones</h3>${Q.obsList(q).map((o) => `<p>${esc(o)}</p>`).join("")}</div>` : ""}
      <ul class="pp-notes">${Q.notesList(q).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
    </div>
  </section>

  ${orph ? teamPeek(q) : wed ? vipPeek(q, count) : ""}

  <section class="pp-includes"><div class="pp-wrap">
    <p class="eyebrow">${wed && !team ? "Qué incluye ser Novios de Ceci" : orph ? "Así trabajamos" : "Qué incluye"}</p>
    <ul>${Q.includes(q).map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
  </div></section>

  <section class="pp-final">
    <p class="eyebrow">${orph ? "Orpheo" : wed && !team ? "Una sola boda por día" : "El Violín de Ceci"}</p>
    <h2>${wed && !team ? "Ceci toca en una sola boda por día." : xv ? "¿Querés escucharme en vivo?" : "Reservemos su fecha."}</h2>
    <p>${!(wed && !team) ? "La fecha se confirma con la seña. Si tienen dudas, escribinos: respondemos personalmente." : `Cuando una fecha se reserva, deja de estar disponible.${q.event_date ? ` Para asegurar el ${Q.fmtDay(q.event_date)}, la fecha se confirma con la seña.` : ""}`}</p>
    <p class="pp-actions center"><a class="btn light" href="${reserve}" target="_blank" rel="noopener" data-ev="propuesta_reservar_final">${xv ? "Quiero reservar mi fecha" : "Queremos reservar la fecha"}</a>
      <a class="btn ghost light" href="${ask}" target="_blank" rel="noopener" data-ev="propuesta_consulta">Tengo una consulta</a>
      <button class="btn ghost light" id="pdf" type="button">Descargar PDF</button></p>
  </section>
  <footer class="pp-foot">${orph ? "Orpheo · una marca de El Violín de Ceci" : "El Violín de Ceci · Cecilia Lezcano"} · WhatsApp +595 985 689454 · <a href="../../">elviolindececi.com</a></footer>`;

  document.querySelectorAll("[data-ev]").forEach((a) => a.addEventListener("click", () => track(a.dataset.ev, { style: "beige" })));
  document.getElementById("pdf").onclick = async (e) => {
    const b = e.currentTarget, old = b.textContent; b.disabled = true; b.textContent = "Preparando…";
    try { const blob = await Q.quotePdfBeige(q, { url: Q.QUOTE_URL + token }); const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = Q.pdfName(q); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); track("propuesta_pdf"); }
    catch (err) { b.textContent = "No se pudo crear el PDF"; setTimeout(() => (b.textContent = old), 3000); return; }
    finally { b.disabled = false; }
    b.textContent = old;
  };
}

// Primicia personalizada de la experiencia Novios de Ceci
function vipPeek(q, count) {
  const names = Q.couple(q), date = q.event_date ? Q.fmtDay(q.event_date) : "Su fecha";
  return `<section class="pp-peek">
    <div class="pp-wrap">
      <p class="eyebrow">Una primicia</p>
      <h2>Así se va a ver su espacio Novios de Ceci.</h2>
      <p class="pp-lead">Al reservar, se abre su espacio privado. Esto es lo que los espera, con sus nombres.</p>
      <div class="pp-cards">
        <article class="pp-card dark">
          <div class="mock-portal"><span class="mk-eyebrow">Novios de Ceci · Mi boda</span><b>${esc(names)}</b><small>${esc(date)}</small>${count ? `<em>${esc(count)}</em>` : ""}</div>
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
          <div class="mock-piece"><small>NOVIOS DE CECI · EL VIOLÍN DE CECI</small><b>Hoy es el día.</b><i>El comienzo de todos sus para siempre.</i></div>
          <h3>El gran día</h3><p>La mañana de la boda les llegan unas palabras para leer antes de empezar.</p>
        </article>
        <article class="pp-card">
          <div class="mock-story"><small>RECIÉN CASADOS</small><b>La bridal era</b><i>terminó.</i><span>${esc(names)}</span></div>
          <h3>El día después</h3><p>Una carta y una historia lista para Instagram: “Fuimos Novios de Ceci”.</p>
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

