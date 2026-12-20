// Panel de Ceci · Tarjeta de bienvenida (dentro de la ficha de cada pareja)
import { sb, $, $$, esc, errText, fmtDate, signedUrl } from "../pwe-core.js?v=8";
import * as WC from "../welcome-card.js?v=8";

const STATE = { pending: ["Pendiente", "vigente"], generated: ["Generada", "done"], sent: ["Envío confirmado", "done"] };
let KIND = "bienvenida";
const PHOTO = { wid: null, img: null, name: "", view: { zoom: 1, x: 50, y: 35 }, variant: "pareja", intensity: 100 }; // foto local para la historia (no se sube el original)
// Fecha sugerida de envío (en la zona horaria de la boda).
function sendDate(w, off) {
  if (off === null || off === undefined) return null;
  const d = new Date(new Date(w.wedding_at).getTime() + off * 86400000);
  return { label: fmtDate(d.toISOString(), w.time_zone), today: new Intl.DateTimeFormat("en-CA", { timeZone: w.time_zone }).format(d) === new Intl.DateTimeFormat("en-CA", { timeZone: w.time_zone }).format(new Date()) };
}

// Genera, sube y registra una pieza (sin pisar el historial).
export async function saveCard(w, kind, n, storyBlob = null) {
  const ops = WC.layout(...n, kind, WC.tierOf(w)), stamp = new Date().toISOString().replace(/[-:.]/g, "").replace("Z", "") + "-" + Math.random().toString(36).slice(2, 6);
  const base = `${w.id}/${kind}/${stamp}-${WC.TEMPLATE_VERSION}`;
  const png = await WC.pngBlob(ops), pdf = WC.pdfBlob(ops, { title: `${WC.PIECES[kind].label} · ${n[0]} & ${n[1]}` });
  const up1 = await sb.storage.from("pwe-private").upload(base + ".png", png, { contentType: "image/png", upsert: false });
  if (up1.error) throw up1.error;
  const up2 = await sb.storage.from("pwe-private").upload(base + ".pdf", pdf, { contentType: "application/pdf", upsert: false });
  if (up2.error) throw up2.error;
  let story = null;
  if (storyBlob) {
    const up3 = await sb.storage.from("pwe-private").upload(base + "-historia.jpg", storyBlob, { contentType: "image/jpeg", upsert: false });
    if (up3.error) throw up3.error; story = base + "-historia.jpg";
  }
  const { error } = await sb.rpc("pwe_record_card", { wid: w.id, p_kind: kind, p_name1: n[0], p_name2: n[1], p_version: WC.TEMPLATE_VERSION, p_png: base + ".png", p_pdf: base + ".pdf", p_story: story });
  if (error) throw error;
}
// Deja listas las piezas que todavía no existen para esa boda (con los nombres de la ficha).
const tried = new Set();
export async function autoPrepare(w, existingKinds = null) {
  if (tried.has(w.id)) return [];
  tried.add(w.id);
  const n = [WC.cleanName(w.partner1), WC.cleanName(w.partner2)];
  if (WC.nameError(n[0], "x") || WC.nameError(n[1], "x")) return [];
  if (!existingKinds) {
    const { data, error } = await sb.from("pwe_welcome_cards").select("kind").eq("wedding_id", w.id);
    if (error) throw error; existingKinds = data.map((x) => x.kind);
  }
  await WC.loadDeps();
  const done = [];
  for (const k of Object.keys(WC.PIECES)) if (!existingKinds.includes(k)) { await saveCard(w, k, n); done.push(WC.PIECES[k].label); }
  return done;
}

export async function renderWelcomeTab(el, { wedding: w, user, onPhoneMissing, names: keep, kind }) {
  if (kind) KIND = kind;
  if (PHOTO.wid !== w.id) Object.assign(PHOTO, { wid: w.id, img: null, name: "", view: { zoom: 1, x: 50, y: 40 } });
  const P = WC.PIECES[KIND];
  el.innerHTML = `<p class="loading">Cargando la plantilla…</p>`;
  const [deps, priv, hist] = await Promise.allSettled([
    WC.loadDeps(),
    sb.from("pwe_card_status").select("kind,status,sent_at").eq("wedding_id", w.id),
    sb.from("pwe_welcome_cards").select("*").eq("wedding_id", w.id).order("created_at", { ascending: false }),
  ]);
  if (deps.status === "rejected") return (el.innerHTML = `<p class="msg err">No se pudo cargar la plantilla (${esc(errText(deps.reason))}). Revisá la conexión y volvé a abrir esta pestaña.</p>`);
  const statuses = Object.fromEntries((priv.value?.data || []).map((x) => [x.kind, x.status]));
  const status = statuses[KIND] || "pending";
  const allHistory = hist.value?.data || [], history = allHistory.filter((h) => (h.kind || "bienvenida") === KIND);
  // Primera vez que se abre: deja preparadas las piezas que falten.
  if (!tried.has(w.id) && hist.status === "fulfilled" && !hist.value.error && Object.keys(WC.PIECES).some((k) => !allHistory.some((h) => (h.kind || "bienvenida") === k))) {
    el.innerHTML = `<p class="loading">Preparando las piezas de ${esc(w.partner1)} y ${esc(w.partner2)}…</p>`;
    let done = [], err = null;
    try { done = await autoPrepare(w, allHistory.map((h) => h.kind || "bienvenida")); } catch (e) { err = e; }
    await renderWelcomeTab(el, { wedding: w, user, onPhoneMissing, names: keep, kind });
    if (err) $("#wc-msg").innerHTML = `<p class="msg err">No se pudieron preparar todas las piezas: ${esc(errText(err))}. Podés generarlas con “Generar y guardar”.</p>`;
    else if (done.length) $("#wc-msg").innerHTML = `<p class="msg ok">Dejé listas: ${esc(done.join(", "))}. Solo falta enviarlas en su momento.</p>`;
    return;
  }
  const sd = sendDate(w, P.dayOffset);
  const phoneOk = !!WC.waNumber(w.couple_phone);
  const canShareFiles = !!(navigator.canShare && navigator.share);

  el.innerHTML = `<div class="wc-pieces" role="tablist" aria-label="Pieza">${Object.entries(WC.PIECES).map(([k, p]) => { const d = sendDate(w, p.dayOffset), stt = statuses[k] || "pending";
      return `<button type="button" role="tab" data-kind="${k}" aria-selected="${k === KIND}" class="${k === KIND ? "on" : ""}"><b>${esc(p.label)}</b><small>${d ? esc(d.label) : esc(p.when)}</small><span class="st ${STATE[stt][1]}">${STATE[stt][0]}</span>${d?.today && stt !== "sent" ? `<em>Hoy toca enviarla</em>` : ""}</button>`; }).join("")}</div>
    <div class="grid g2 wc-grid">
    <section class="card wc-controls"><h2>${esc(P.label)}</h2>
      <p>${WC.tierOf(w).team ? `<span class="st vigente">Boda del equipo · toca ${esc(WC.tierOf(w).player)}</span> <span class="muted">Las piezas van firmadas por Ceci y ${esc(WC.tierOf(w).player)}, sin el sello Novios VIP.</span>` : `<span class="st done">✦ Novios VIP · toca Ceci</span>`}</p>
      <p class="muted">${esc(P.when)}${sd ? ` · <b>${esc(sd.label)}</b>` : ""}. WhatsApp no permite programar envíos desde la web: ese día abrí esta pestaña y tocá “Enviar por WhatsApp”.</p>
      <p class="muted">Los nombres salen de la ficha. Podés cambiarlos solo para esta pieza: los datos de la pareja no se modifican.</p>
      <p>Estado: <span class="st ${STATE[status][1]}" id="wc-status">${STATE[status][0]}</span></p>
      <form id="wc-form" novalidate>
        <div class="row2"><label class="f"><span>Nombre del primer integrante</span><input type="text" name="n1" maxlength="60" value="${esc(keep?.[0] ?? w.partner1)}" autocomplete="off"></label>
        <label class="f"><span>Nombre del segundo integrante</span><input type="text" name="n2" maxlength="60" value="${esc(keep?.[1] ?? w.partner2)}" autocomplete="off"></label></div>
        <div id="wc-msg" role="status"></div>
        <div class="wc-actions">
          <button class="btn" type="submit" id="wc-gen">Generar y guardar</button>
          <button class="btn ghost" type="button" id="wc-png">Descargar PNG</button>
          <button class="btn ghost" type="button" id="wc-pdf">Descargar PDF</button>
          ${canShareFiles ? `<button class="btn ghost" type="button" id="wc-share">Compartir imagen</button>` : ""}
        </div>
      </form>
      <h3 class="wc-h3">Mensaje para la pareja</h3>
      <textarea id="wc-text" rows="11" readonly aria-label="Mensaje de bienvenida"></textarea>
      <div class="wc-actions">
        <a class="btn" id="wc-wa" target="_blank" rel="noopener" ${phoneOk ? "" : 'aria-disabled="true"'}>Enviar por WhatsApp</a>
        <button class="btn ghost" type="button" id="wc-copy">Copiar mensaje</button>
      </div>
      <p class="muted wc-note">${phoneOk ? `Se abre WhatsApp con ${esc(w.couple_phone)} y el mensaje listo. La imagen no se adjunta sola: descargala (o usá “Compartir imagen” en el celular) y adjuntala en la conversación.`
        : `Falta el WhatsApp de la pareja. <button class="link" type="button" id="wc-phone">Cargalo en “Datos y portada”</button>.`}</p>
      <p class="wc-sent"><button class="btn sm ${status === "sent" ? "ghost" : ""}" type="button" id="wc-mark">${status === "sent" ? "Quitar confirmación de envío" : "Marcar envío confirmado"}</button></p>
    </section>
    <section class="card wc-preview-card"><h2>Vista previa</h2>
      <div class="wc-preview"><canvas id="wc-canvas" width="1080" height="1528" aria-label="Vista previa de ${esc(P.label)}"></canvas></div>
      <p class="muted">PNG 1080 × 1528 para WhatsApp · PDF A5 vertical con 3 mm de sangrado. ${KIND === "bienvenida" ? "El QR lleva a elviolindececi.com/mi-boda." : KIND === "ayer" ? "El QR lleva a dejar una reseña en Google." : ""}</p>
    </section></div>
    ${KIND === "ayer" ? `<section class="card wc-story" style="margin-top:20px"><h2>Historia para Instagram</h2>
      <div class="wc-story-grid"><div>
        <p class="muted">Subí una foto de los novios (ideal vertical) y se arma la historia a foto completa (1080 × 1920).</p>
        <div class="seg" role="radiogroup" aria-label="Versión">
          <button type="button" data-var="pareja" class="${PHOTO.variant === "pareja" ? "on" : ""}">Para la pareja<small>“La bridal era terminó”</small></button>
          <button type="button" data-var="ceci" class="${PHOTO.variant === "ceci" ? "on" : ""}">Para Ceci<small>“Ayer sonó su para siempre”</small></button></div>
        ${PHOTO.variant === "ceci" ? (w.social_ok ? `<p class="muted">Mencioná a la pareja con el sticker de Instagram${w.instagram1 || w.instagram2 ? `: ${esc([w.instagram1, w.instagram2].filter(Boolean).join(" · "))}` : ""}.${w.instagram1 || w.instagram2 ? "" : " Cargá sus usuarios en “Datos y portada” para que aparezcan en la imagen."}</p>` : `<p class="msg err">La pareja todavía no autorizó compartir fotos en redes. Marcalo en “Datos y portada” cuando te den el ok.</p>`) : `<p class="muted">Se envía con la carta. Pediles que agreguen la mención @elviolindececi al subirla.</p>`}
        <label class="btn ghost sm" style="cursor:pointer">${PHOTO.img ? "Cambiar foto" : "Elegir foto"}<input type="file" id="st-file" accept="image/jpeg,image/png,image/webp,image/heic" hidden></label>
        ${PHOTO.img ? `<span class="muted" style="margin-left:10px">${esc(PHOTO.name)}</span> <button class="link" type="button" id="st-clear">Quitar</button>
        <div class="wc-sliders"><label class="f"><span>Filtro editorial cálido · <b id="st-int-v">${PHOTO.intensity}%</b> <small class="muted">(0 % = foto original)</small></span><input type="range" id="st-int" min="0" max="100" step="5" value="${PHOTO.intensity}"></label><label class="f"><span>Zoom</span><input type="range" id="st-zoom" min="1" max="2.5" step="0.01" value="${PHOTO.view.zoom}"></label>
          <label class="f"><span>Mover a los lados</span><input type="range" id="st-x" min="0" max="100" step="1" value="${PHOTO.view.x}"></label>
          <label class="f"><span>Mover arriba / abajo</span><input type="range" id="st-y" min="0" max="100" step="1" value="${PHOTO.view.y}"></label></div>
        <div class="wc-actions"><button class="btn ghost" type="button" id="st-dl">Descargar historia</button>${canShareFiles ? `<button class="btn ghost" type="button" id="st-share">Compartir historia</button>` : ""}</div>` : ""}
        <div id="st-msg"></div></div>
        <div class="wc-preview story">${PHOTO.img ? `<canvas id="st-canvas" width="1080" height="1920" aria-label="Vista previa de la historia"></canvas>` : `<div class="st-empty">La vista previa aparece al elegir la foto</div>`}</div>
      </div></section>` : ""}
    <section class="card" style="margin-top:20px;overflow-x:auto"><h2>Historial · ${esc(P.label)}</h2>
      ${history.length ? `<table class="table"><thead><tr><th>Fecha</th><th>Nombres</th><th>Generada por</th><th>Plantilla</th><th>Archivos</th></tr></thead><tbody>
      ${history.map((h) => `<tr><td>${fmtDate(h.created_at, w.time_zone, true)}</td><td>${esc(h.name1)} &amp; ${esc(h.name2)}</td><td>${esc(h.created_by_email || "—")}</td><td>${esc(h.template_version)}</td>
        <td>${h.png_path ? `<button class="link" data-file="${esc(h.png_path)}">PNG</button>` : ""} ${h.pdf_path ? ` · <button class="link" data-file="${esc(h.pdf_path)}">PDF</button>` : ""}${h.story_path ? ` · <button class="link" data-file="${esc(h.story_path)}">Historia</button>` : ""}</td></tr>`).join("")}</tbody></table>`
        : `<p class="muted">Todavía no se generó esta pieza para esta pareja.</p>`}
    </section>`;

  const form = $("#wc-form"), canvas = $("#wc-canvas");
  const msg = (t, cls = "ok") => ($("#wc-msg").innerHTML = t ? `<p class="msg ${cls}">${esc(t)}</p>` : "");
  const names = () => [WC.cleanName(form.n1.value), WC.cleanName(form.n2.value)];
  const invalid = () => { const [a, b] = names(); return WC.nameError(a, "el primer nombre") || WC.nameError(b, "el segundo nombre"); };
  let timer = 0;
  const refresh = () => {
    const bad = invalid(), [a, b] = names();
    $("#wc-text").value = WC.welcomeMessage(a || "…", b || "…", KIND, WC.tierOf(w)) + (KIND === "ayer" && PHOTO.img ? `\n\nPD: ${WC.tierOf(w).team ? "les preparamos" : "les preparé"} una imagen para sus historias de Instagram. Si la suben, agreguen la mención @elviolindececi así la ${WC.tierOf(w).team ? "compartimos" : "comparto"} 🎻` : "");
    const wa = WC.waLink(w.couple_phone, $("#wc-text").value);
    if (wa && !bad) { $("#wc-wa").href = wa; $("#wc-wa").removeAttribute("aria-disabled"); } else { $("#wc-wa").removeAttribute("href"); $("#wc-wa").setAttribute("aria-disabled", "true"); }
    if (bad) return msg(bad, "err");
    msg("");
    WC.drawCanvas(canvas, WC.layout(a, b, KIND, WC.tierOf(w)), 1);
    drawStory();
  };
  const dateLabel = () => new Intl.DateTimeFormat("es-PY", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: w.time_zone }).format(new Date(w.wedding_at)).replace(/\//g, " · ");
  function drawStory() { const sc = $("#st-canvas"); if (sc && PHOTO.img) { const [a, b] = names(); WC.drawStory(sc, PHOTO.img, a, b, dateLabel(), PHOTO.view, { variant: PHOTO.variant, handles: [w.instagram1, w.instagram2], intensity: PHOTO.intensity, team: WC.tierOf(w).team }); } }
  const rerender = () => renderWelcomeTab(el, { wedding: w, user, onPhoneMissing, names: names() });
  form.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(refresh, 120); });
  refresh();

  const download = (blob, name) => { const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  const guard = () => { const bad = invalid(); if (bad) { msg(bad, "err"); return null; } return names(); };
  const busy = async (btn, label, fn) => { const old = btn.textContent; btn.disabled = true; btn.textContent = label; try { await fn(); } catch (e) { msg(errText(e), "err"); } finally { btn.disabled = false; btn.textContent = old; } };

  $("#wc-png").onclick = (e) => { const n = guard(); if (n) busy(e.currentTarget, "Preparando…", async () => download(await WC.pngBlob(WC.layout(...n, KIND, WC.tierOf(w))), WC.fileBase(...n, KIND) + ".png")); };
  $("#wc-pdf").onclick = (e) => { const n = guard(); if (n) busy(e.currentTarget, "Preparando…", async () => download(WC.pdfBlob(WC.layout(...n, KIND, WC.tierOf(w)), { title: `${P.label} · ${n[0]} & ${n[1]}` }), WC.fileBase(...n, KIND) + ".pdf")); };
  if ($("#wc-share")) $("#wc-share").onclick = (e) => {
    const n = guard(); if (!n) return;
    busy(e.currentTarget, "Abriendo…", async () => {
      const file = new File([await WC.pngBlob(WC.layout(...n, KIND, WC.tierOf(w)))], WC.fileBase(...n, KIND) + ".png", { type: "image/png" });
      if (!navigator.canShare({ files: [file] })) { download(file, file.name); return msg("Este dispositivo no comparte archivos: la imagen se descargó para que la adjuntes en WhatsApp."); }
      try { await navigator.share({ files: [file], text: $("#wc-text").value }); } catch (err) { if (err?.name !== "AbortError") throw err; }
    });
  };
  $("#wc-copy").onclick = async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText($("#wc-text").value); b.textContent = "Copiado"; } catch { $("#wc-text").select(); document.execCommand?.("copy"); b.textContent = "Seleccionado"; }
    setTimeout(() => (b.textContent = "Copiar mensaje"), 2500);
  };
  $("#wc-wa").onclick = (e) => { if (e.currentTarget.getAttribute("aria-disabled") === "true") { e.preventDefault(); msg(phoneOk ? invalid() : "Falta el WhatsApp de la pareja en “Datos y portada”.", "err"); } };
  if ($("#wc-phone")) $("#wc-phone").onclick = () => onPhoneMissing?.();

  if ($("#st-file")) $("#st-file").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { PHOTO.img = await WC.loadPhoto(f); PHOTO.name = f.name; PHOTO.view = { zoom: 1, x: 50, y: 40 }; rerender(); }
    catch (err) { $("#st-msg").innerHTML = `<p class="msg err">${esc(errText(err))}</p>`; }
  };
  if ($("#st-int")) $("#st-int").oninput = (e) => { PHOTO.intensity = +e.target.value; $("#st-int-v").textContent = PHOTO.intensity + "%"; drawStory(); };
  $$("[data-var]", el).forEach((b) => (b.onclick = () => { PHOTO.variant = b.dataset.var; rerender(); }));
  if ($("#st-clear")) $("#st-clear").onclick = () => { PHOTO.img = null; PHOTO.name = ""; rerender(); };
  for (const k of ["zoom", "x", "y"]) { const r = $("#st-" + k); if (r) r.oninput = () => { PHOTO.view[k] = +r.value; drawStory(); }; }
  const storyFile = async () => { const n = guard(); if (!n) return null;
    if (PHOTO.variant === "ceci" && !w.social_ok) { $("#st-msg").innerHTML = `<p class="msg err">Falta la autorización de la pareja para compartir en redes.</p>`; return null; } drawStory(); return new File([await WC.storyBlob($("#st-canvas"))], WC.fileBase(...n, "ayer").replace("Ayer-se-casaron", PHOTO.variant === "ceci" ? "Historia-Ceci" : "Historia") + ".jpg", { type: "image/jpeg" }); };
  if ($("#st-dl")) $("#st-dl").onclick = (e) => busy(e.currentTarget, "Preparando…", async () => { const f = await storyFile(); if (f) download(f, f.name); });
  if ($("#st-share")) $("#st-share").onclick = (e) => busy(e.currentTarget, "Abriendo…", async () => {
    const f = await storyFile(); if (!f) return;
    if (!navigator.canShare({ files: [f] })) return download(f, f.name);
    try { await navigator.share({ files: [f] }); } catch (err) { if (err?.name !== "AbortError") throw err; }
  });

  form.onsubmit = (e) => {
    e.preventDefault(); const n = guard(); if (!n) return;
    busy($("#wc-gen"), "Generando…", async () => {
      let sb2 = null;
      if (KIND === "ayer" && PHOTO.img && $("#st-canvas")) { const v = PHOTO.variant; PHOTO.variant = "pareja"; drawStory(); sb2 = await WC.storyBlob($("#st-canvas")); PHOTO.variant = v; drawStory(); }
      await saveCard(w, KIND, n, sb2);
      await renderWelcomeTab(el, { wedding: w, user, onPhoneMissing, names: n });
      $("#wc-msg").innerHTML = `<p class="msg ok">${esc(P.label)}: generada y guardada en el historial. Ya podés descargarla o enviarla.</p>`;
    });
  };
  $("#wc-mark").onclick = (e) => busy(e.currentTarget, "Guardando…", async () => {
    const { error } = await sb.rpc("pwe_set_card_status", { wid: w.id, p_kind: KIND, p_status: status === "sent" ? (history.length ? "generated" : "pending") : "sent" });
    if (error) throw error;
    await renderWelcomeTab(el, { wedding: w, user, onPhoneMissing, names: names() });
  });
  $$("[data-kind]", el).forEach((b) => (b.onclick = () => renderWelcomeTab(el, { wedding: w, user, onPhoneMissing, names: names(), kind: b.dataset.kind })));
  $$("[data-file]", el).forEach((b) => (b.onclick = async () => {
    const u = await signedUrl(b.dataset.file, 300);
    if (!u) return msg("No se pudo abrir el archivo.", "err");
    window.open(u, "_blank", "noopener");
  }));
}
