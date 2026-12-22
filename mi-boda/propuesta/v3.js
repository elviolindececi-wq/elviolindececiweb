// Propuesta musical v3: arma la página con el contenido que Ceci edita en el panel + los datos del presupuesto.
import * as Q from "../quote.js?v=10";
import { fill, embedUrl, isAudio } from "../proposal-content.js?v=4";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const PLAY = `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="#2B211A"/></svg>`;
const OK = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#7A5A35" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const NO = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 12h10" fill="none" stroke="#B8A894" stroke-width="2" stroke-linecap="round"/></svg>`;
const img = (u) => esc(u || "");
const weekday = (d) => { try { const s = new Intl.DateTimeFormat("es-PY", { weekday: "long", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z")); return s[0].toUpperCase() + s.slice(1); } catch (e) { return ""; } };

export function renderV3(q, c, { app, token, preview, track, sessionToken }) {
  const team = Q.isTeam(q), ty = Q.evType(q), wed = ty === "boda", xv = ty === "xv", orph = team && wed;
  const cur = q.currency || "PYG", opts = Q.optionsOf(q), t = Q.totals(q), names = Q.couple(q);
  const vars = { nombres: names, p1: q.partner1 || "", p2: q.partner2 || "", fecha: q.event_date ? Q.fmtDay(q.event_date).replace(/ de \d{4}$/, "") : "" };
  const F = (s) => esc(fill(s, vars));
  const until = q.event_date ? Q.daysLeft(q.event_date) : null, left = Q.daysLeft(q.valid_until), expired = left !== null && left < 0 && q.status !== "accepted";
  const count = until === null ? "" : until > 1 ? (wed ? `Faltan ${until} días para su para siempre` : `Faltan ${until} días`) : until === 1 ? "¡Es mañana!" : until === 0 ? "¡Es hoy!" : "";
  const reserve = Q.whatsappReserve(q), ask = Q.whatsappAsk(q), you = xv ? "vos" : "ustedes";
  const rec = opts.find((o) => o.featured) || opts[0];
  document.title = `Propuesta para ${names} · ${orph ? "Orpheo" : "El Violín de Ceci"}`;
  const hidden = new Set(c.hidden || []);
  const show = (id) => !hidden.has(id);

  const S = {
    carta: () => `<section class="v-wrap v-letter">
      <img src="${img(c.carta.photo)}" alt="${team ? "Violinista tocando en vivo" : "Ceci tocando el violín"}" loading="lazy">
      <div><p class="v-eye">${esc(c.carta.eyebrow)}</p><p class="v-letter-txt">${q.intro ? esc(q.intro) : F(c.carta.text)}</p>
      <p class="v-sign">${team ? esc(Q.playerName(q)) : esc(c.carta.firma || "Ceci")}</p></div></section>`,

    video: () => { const ig = /instagram\.com/i.test(c.video.url || "");
      if (!embedUrl(c.video.url) && !(c.video.songs || []).length) return "";
      return `<section class="v-dark"><div class="v-wrap v-video-g">
      ${embedUrl(c.video.url) ? `<div class="v-video ${ig ? "ig" : ""}" id="v-video" style="background-image:url('${img(c.video.cover)}')">
        <button class="v-play" type="button" aria-label="Reproducir el video"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="#2B211A"/></svg></button>
        <span class="v-vcap">${ig ? "Reel de @elviolindececi" : "Video"} · tocá para verlo acá</span></div>` : "<div></div>"}
      <div><p class="v-eye">${esc(c.video.eyebrow)}</p><h2 class="v-h2">${F(c.video.title)}</h2><p class="v-lead">${F(c.video.text)}</p>
      ${(c.video.songs || []).length ? `<div class="v-songs">${c.video.songs.map((s) => isAudio(s.url)
        ? `<button class="v-song" type="button" data-audio="${img(s.url)}" aria-label="Escuchar ${esc(s.title)}"><i>${PLAY}</i><span><b>${esc(s.title)}</b><small>${esc(s.moment)}</small></span><em class="v-time"></em><span class="v-prog" aria-hidden="true"></span></button>`
        : s.url ? `<a class="v-song" href="${img(s.url)}" target="_blank" rel="noopener" data-ev="propuesta_cancion"><i>${PLAY}</i><span><b>${esc(s.title)}</b><small>${esc(s.moment)}</small></span></a>`
        : `<button class="v-song" type="button" data-playvideo><i>${PLAY}</i><span><b>${esc(s.title)}</b><small>${esc(s.moment)}</small></span></button>`).join("")}</div>` : ""}
      </div></div></section>`; },

    galeria: () => (c.galeria.items || []).length ? `<section class="v-wrap"><div class="v-gal-h"><div><p class="v-eye">${esc(c.galeria.eyebrow)}</p><h2 class="v-h2" style="margin:0">${F(c.galeria.title)}</h2></div>${c.galeria.text ? `<p class="v-lead" style="max-width:360px">${F(c.galeria.text)}</p>` : ""}</div>
      <div class="v-gal">${c.galeria.items.map((g) => `<figure><img src="${img(g.photo)}" alt="${esc(g.names)}" loading="lazy"><figcaption>${esc(g.names)}${g.credit ? `<small>Foto: ${esc(g.credit)}</small>` : ""}</figcaption></figure>`).join("")}</div></section>` : "",

    paquetes: () => { if (!opts.length && !t.items.length) return "";
      const card = (o, i) => `<article class="v-pack ${o.featured ? "rec" : ""} ${o === rec ? "show" : ""}" data-i="${i}">
        ${o.featured ? `<span class="v-badge">Recomendada para ${you}</span>` : ""}
        <p class="ln">${esc(Q.lineInfo(o.line).short || Q.lineInfo(o.line).title)}</p><h3>${esc(o.tier || o.label)}</h3><p class="sc">${esc(o.scope)}</p>
        <p class="pr">${Q.fmtMoney(o.amount, cur)}</p>${q.deposit_pct ? `<p class="dp">Seña para reservar: ${Q.fmtMoney(Q.depositOf(o.amount, q), cur)}</p>` : `<p class="dp"></p>`}
        ${o.instruments.length ? `<div class="v-inst">${o.instruments.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
        ${o.includes.length ? `<ul class="v-inc">${o.includes.map((x) => `<li class="${x.on ? "" : "off"}">${x.on ? OK : NO}<span>${esc(x.t)}</span></li>`).join("")}</ul>` : `<p class="det">${esc(o.detail)}</p>`}
        <a class="v-btn ${o.featured ? "solid" : ""}" href="${Q.whatsappReserve(q, o)}" target="_blank" rel="noopener" data-ev="propuesta_elegir">Elegir ${esc(o.tier || "esta")}</a></article>`;
      return `<section class="v-wrap" id="paquetes" style="padding-bottom:40px"><div class="v-center"><p class="v-eye">${esc(c.paquetes.eyebrow)}</p><h2 class="v-h2">${opts.length > 1 ? F(c.paquetes.title) : xv ? "Tu propuesta" : "Su propuesta"}</h2>${c.paquetes.text && opts.length ? `<p class="v-lead">${F(c.paquetes.text)}</p>` : ""}</div>
      ${opts.length > 1 ? `<div class="v-tabs" role="tablist">${opts.map((o, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${o === rec}">${esc(o.tier || "Opción " + (i + 1))}</button>`).join("")}</div>` : ""}
      ${opts.length ? `<div class="v-packs ${opts.length > 1 ? "tabbed" : ""}" style="--n:${Math.min(opts.length, 3)}">${opts.map(card).join("")}</div>` : ""}
      ${t.items.length ? `<div class="v-table">${opts.length ? `<p class="v-eye" style="margin:18px 0 4px">Además, a medida</p>` : ""}
        ${t.items.map((i) => `<div class="v-row"><div><b>${esc(i.label)}</b>${i.detail ? `<small>${esc(i.detail)}</small>` : ""}</div><span>${Q.fmtMoney(i.amount, cur)}</span></div>`).join("")}
        ${t.discount ? `<div class="v-row sub"><div>Subtotal</div><span>${Q.fmtMoney(t.subtotal, cur)}</span></div><div class="v-row sub"><div>Descuento</div><span>− ${Q.fmtMoney(t.discount, cur)}</span></div>` : ""}
        <div class="v-row tot"><div>Total</div><span>${Q.fmtMoney(t.total, cur)}</span></div>
        ${q.deposit_pct ? `<div class="v-row sub"><div>Seña para reservar (${q.deposit_pct} %)</div><span>${Q.fmtMoney(t.deposit, cur)}</span></div>` : ""}</div>` : ""}
      ${show("amedida") ? S.amedida() : ""}
      ${Q.obsList(q).length ? `<div class="v-obs"><p class="v-eye">Observaciones</p>${Q.obsList(q).map((o) => `<p>${esc(o)}</p>`).join("")}</div>` : ""}
      ${q.valid_until ? `<p class="v-valid ${expired ? "late" : ""}">${expired ? `Esta propuesta venció el ${Q.fmtDay(q.valid_until)}. Escribinos y la actualizamos.` : left === 0 ? "Esta propuesta vence hoy." : `Propuesta válida hasta el ${Q.fmtDay(q.valid_until)} · ${left === 1 ? "queda 1 día" : `quedan ${left} días`}`}</p>` : ""}
      </section>`; },

    amedida: () => `<div class="v-custom"><div style="flex:1 1 420px"><p class="v-eye" style="margin-bottom:6px">${esc(c.amedida.eyebrow)}</p><p class="t">${F(c.amedida.title)}</p></div>
      ${(c.amedida.instruments || []).length ? `<div class="v-chips">${c.amedida.instruments.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
      <a class="v-btn" href="${Q.whatsappAsk(q).replace(/text=[^&]*/, "text=" + encodeURIComponent(`¡Hola Ceci! ${xv ? "Soy" : "Somos"} ${names}. Vimos la propuesta y queremos armar un formato a medida:`))}" target="_blank" rel="noopener" data-ev="propuesta_a_medida">${esc(c.amedida.cta || "Pedir una a medida")}</a></div>`,

    equipos: () => (c.equipos.items || []).length ? `<section class="v-wrap" style="padding-top:30px"><div class="v-eq"><div><p class="v-eye">${esc(c.equipos.eyebrow)}</p><h2 class="v-h2">${F(c.equipos.title)}</h2><p class="v-lead">${F(c.equipos.text)}</p></div>
      <div class="v-eq-g">${c.equipos.items.map((e) => `<figure>${e.photo ? `<img src="${img(e.photo)}" alt="${esc(e.name)}" loading="lazy">` : ""}<figcaption><b>${esc(e.name)}</b><span>${esc(e.desc)}</span>${e.qty ? `<em>× ${esc(e.qty)}</em>` : ""}</figcaption></figure>`).join("")}</div></div></section>` : "",

    testimonios: () => (c.testimonios.items || []).length ? `<section class="v-paper"><div class="v-wrap"><p class="v-eye">${esc(c.testimonios.eyebrow)}</p><h2 class="v-h2" style="margin-bottom:44px">${F(c.testimonios.title)}</h2>
      <div class="v-tests">${c.testimonios.items.map((x) => `<figure><span class="q" aria-hidden="true">“</span><blockquote>${esc(x.text)}</blockquote><figcaption>${esc(x.name)}</figcaption></figure>`).join("")}</div></div></section>` : "",

    vip: () => wed && !team ? `<section class="v-wrap v-vip"><div><p class="v-eye">${esc(c.vip.eyebrow)}</p><h2 class="v-h2">${F(c.vip.title)}</h2><p class="v-lead">${F(c.vip.text)}</p>
      <ul>${(c.vip.bullets || []).map((b) => `<li>· ${esc(b)}</li>`).join("")}</ul></div>
      <div class="v-vip-m"><div class="v-mk1"><span>Novios de Ceci · Mi boda</span><b>${esc(names)}</b><small>${esc(count)}</small></div>
      <div class="v-mk2"><div><span>Entrada de la novia</span><b>Canon in D</b></div><div><span>Salida</span><b>Viva la Vida</b></div><div><span>Primer baile</span><b>¿Cuál sueñan?</b></div></div>
      <img class="v-mk3" src="../img/guia-completa-portada.jpg" alt="Portada de la guía Nos comprometimos, ¿y ahora qué?" loading="lazy"></div></section>` : "",

    pasos: () => `<section class="v-paper"><div class="v-wrap v-steps" style="padding-top:80px;padding-bottom:80px"><div><p class="v-eye">${esc(c.pasos.eyebrow)}</p>
      <ol>${(c.pasos.items || []).map((s, i) => `<li><span>${i + 1}</span><span><b>${F(s.title)}</b> ${F(s.text)}</span></li>`).join("")}</ol></div>
      <div><p class="v-eye">Importante</p><ul>${Q.notesList(q).map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div></div></section>`,

    cierre: () => `<section class="v-dark"><div class="v-wrap v-final"><p class="v-eye">${esc(c.cierre.eyebrow)}</p>
      <h2 class="v-h2">${q.status === "accepted" ? "¡Fecha reservada! Gracias por elegirnos." : q.event_date ? F(c.cierre.title) : xv ? "Tu fecha todavía puede ser tuya." : "Su fecha todavía está libre."}</h2>
      <p class="v-lead">${F(c.cierre.text)}</p>
      <div class="v-acts"><a class="v-btn light" href="${reserve}" target="_blank" rel="noopener" data-ev="propuesta_reservar_final">Reservar por WhatsApp</a>
      <a class="v-btn ghost-l" href="${ask}" target="_blank" rel="noopener" data-ev="propuesta_consulta">Tengo una consulta</a>
      <button class="v-btn ghost-l" id="pdf" type="button">Descargar PDF</button></div></div></section>`,
  };

  const hero = `<header class="v-top"><span class="v-brand">${orph ? `Orpheo<small>una marca de El Violín de Ceci</small>` : "El Violín de Ceci"}</span><a class="v-btn" href="#paquetes">${xv ? "Reservar mi fecha" : "Reservar nuestra fecha"}</a></header>
    <section class="v-hero" style="background-image:url('${img(c.portada.photo)}')"><div class="v-hero-in">
      <p class="v-eye">${esc(c.portada.eyebrow)}</p><h1>${esc(names)}</h1>
      <p class="v-meta">${[q.event_date && `${weekday(q.event_date)} ${Q.fmtDay(q.event_date)}`, q.venue, q.city].filter(Boolean).map(esc).join(" · ")}</p>
      <div class="v-hero-act"><a class="v-btn light" href="#paquetes">${esc(c.portada.cta)}</a>${count ? `<span class="v-pill">${esc(count)}</span>` : ""}</div></div>
      ${c.portada.credit ? `<span class="v-credit">${esc(c.portada.credit)}</span>` : ""}</section>`;

  const body = (c.order || []).filter((id) => id !== "portada" && id !== "amedida" && show(id)).map((id) => (S[id] ? S[id]() : "")).join("");
  app.innerHTML = `${preview || sessionToken() ? `<div class="v-preview">Vista previa${q.status === "draft" ? " · borrador (el cliente todavía no puede abrirla)" : ""}</div>` : ""}
    ${show("portada") ? hero : `<header class="v-top" style="position:static;background:var(--ink)">${""}<span class="v-brand">${orph ? "Orpheo" : "El Violín de Ceci"}</span></header>`}
    ${body}
    <footer class="v-foot">${orph ? "Orpheo · una marca de El Violín de Ceci" : "El Violín de Ceci · Cecilia Lezcano"} · ${Q.PHONES} · <a href="../../">elviolindececi.com</a></footer>
    ${rec ? `<div class="v-bar"><span>${esc(Q.lineInfo(rec.line).short || "")} ${esc(rec.tier)}<br><b>${Q.fmtMoney(rec.amount, cur)}</b></span><a class="v-btn light" href="${Q.whatsappReserve(q, rec)}" target="_blank" rel="noopener" data-ev="propuesta_reservar_barra">Reservar</a></div>` : ""}`;

  // Interacciones
  document.querySelectorAll("[data-ev]").forEach((a) => a.addEventListener("click", () => track(a.dataset.ev, { style: "v3" })));
  const vid = document.getElementById("v-video");
  const play = () => { if (!vid || vid.querySelector("iframe")) return; const f = document.createElement("iframe"); f.src = embedUrl(c.video.url); f.title = "Video de Ceci en vivo"; f.allow = "autoplay; encrypted-media; picture-in-picture"; f.allowFullscreen = true; f.loading = "lazy"; vid.innerHTML = ""; vid.style.backgroundImage = "none"; vid.append(f); track("propuesta_video", {}); };
  vid?.querySelector(".v-play")?.addEventListener("click", play);
  document.querySelectorAll("[data-playvideo]").forEach((b) => b.addEventListener("click", () => { play(); vid?.scrollIntoView({ behavior: "smooth", block: "center" }); }));
  // Temas para escuchar: un solo reproductor, play/pausa en cada tema
  const PAUSE = `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="#2B211A"/></svg>`;
  let audio = null, playing = null;
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const reset = (b) => { if (!b) return; b.classList.remove("on"); b.querySelector("i").innerHTML = PLAY; b.querySelector(".v-prog").style.width = "0"; b.querySelector(".v-time").textContent = ""; };
  document.querySelectorAll("[data-audio]").forEach((b) => b.addEventListener("click", () => {
    if (!audio) {
      audio = new Audio(); audio.preload = "none";
      audio.addEventListener("timeupdate", () => { if (!playing || !audio.duration) return; playing.querySelector(".v-prog").style.width = (audio.currentTime / audio.duration) * 100 + "%"; playing.querySelector(".v-time").textContent = mmss(audio.duration - audio.currentTime); });
      audio.addEventListener("ended", () => { reset(playing); playing = null; });
    }
    if (playing === b) { if (audio.paused) { audio.play().catch(() => {}); b.classList.add("on"); b.querySelector("i").innerHTML = PAUSE; } else { audio.pause(); b.querySelector("i").innerHTML = PLAY; } return; }
    reset(playing); playing = b; b.classList.add("on"); b.querySelector("i").innerHTML = PAUSE;
    audio.src = b.dataset.audio; audio.play().catch(() => { reset(b); if (playing === b) playing = null; }); track("propuesta_tema", { tema: b.querySelector("b").textContent });
  }));
  const packs = [...document.querySelectorAll(".v-pack")];
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    packs.forEach((p) => p.classList.toggle("show", p.dataset.i === b.dataset.tab));
  }));
  const pdf = document.getElementById("pdf");
  if (pdf) pdf.onclick = async () => {
    const old = pdf.textContent; pdf.disabled = true; pdf.textContent = "Preparando…";
    try { const blob = await Q.pdfFor(q, { url: Q.QUOTE_URL + token, content: c }); const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = Q.pdfName(q); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); track("propuesta_pdf", {}); pdf.textContent = old; }
    catch (e) { pdf.textContent = "No se pudo crear el PDF"; setTimeout(() => (pdf.textContent = old), 3000); }
    finally { pdf.disabled = false; }
  };
}
