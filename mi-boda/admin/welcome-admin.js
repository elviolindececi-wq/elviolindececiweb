// Panel de Ceci · Tarjeta de bienvenida (dentro de la ficha de cada pareja)
import { sb, $, $$, esc, errText, fmtDate, signedUrl } from "../pwe-core.js?v=8";
import * as WC from "../welcome-card.js?v=2";

const STATE = { pending: ["Pendiente", "vigente"], generated: ["Generada", "done"], sent: ["Envío confirmado", "done"] };
let KIND = "bienvenida";
// Fecha sugerida de envío (en la zona horaria de la boda).
function sendDate(w, off) {
  if (off === null || off === undefined) return null;
  const d = new Date(new Date(w.wedding_at).getTime() + off * 86400000);
  return { label: fmtDate(d.toISOString(), w.time_zone), today: new Intl.DateTimeFormat("en-CA", { timeZone: w.time_zone }).format(d) === new Intl.DateTimeFormat("en-CA", { timeZone: w.time_zone }).format(new Date()) };
}

export async function renderWelcomeTab(el, { wedding: w, user, onPhoneMissing, names: keep, kind }) {
  if (kind) KIND = kind;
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
  const sd = sendDate(w, P.dayOffset);
  const phoneOk = !!WC.waNumber(w.couple_phone);
  const canShareFiles = !!(navigator.canShare && navigator.share);

  el.innerHTML = `<div class="wc-pieces" role="tablist" aria-label="Pieza">${Object.entries(WC.PIECES).map(([k, p]) => { const d = sendDate(w, p.dayOffset), stt = statuses[k] || "pending";
      return `<button type="button" role="tab" data-kind="${k}" aria-selected="${k === KIND}" class="${k === KIND ? "on" : ""}"><b>${esc(p.label)}</b><small>${d ? esc(d.label) : esc(p.when)}</small><span class="st ${STATE[stt][1]}">${STATE[stt][0]}</span>${d?.today && stt !== "sent" ? `<em>Hoy toca enviarla</em>` : ""}</button>`; }).join("")}</div>
    <div class="grid g2 wc-grid">
    <section class="card wc-controls"><h2>${esc(P.label)}</h2>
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
    <section class="card" style="margin-top:20px;overflow-x:auto"><h2>Historial · ${esc(P.label)}</h2>
      ${history.length ? `<table class="table"><thead><tr><th>Fecha</th><th>Nombres</th><th>Generada por</th><th>Plantilla</th><th>Archivos</th></tr></thead><tbody>
      ${history.map((h) => `<tr><td>${fmtDate(h.created_at, w.time_zone, true)}</td><td>${esc(h.name1)} &amp; ${esc(h.name2)}</td><td>${esc(h.created_by_email || "—")}</td><td>${esc(h.template_version)}</td>
        <td>${h.png_path ? `<button class="link" data-file="${esc(h.png_path)}">PNG</button>` : ""} ${h.pdf_path ? ` · <button class="link" data-file="${esc(h.pdf_path)}">PDF</button>` : ""}</td></tr>`).join("")}</tbody></table>`
        : `<p class="muted">Todavía no se generó esta pieza para esta pareja.</p>`}
    </section>`;

  const form = $("#wc-form"), canvas = $("#wc-canvas");
  const msg = (t, cls = "ok") => ($("#wc-msg").innerHTML = t ? `<p class="msg ${cls}">${esc(t)}</p>` : "");
  const names = () => [WC.cleanName(form.n1.value), WC.cleanName(form.n2.value)];
  const invalid = () => { const [a, b] = names(); return WC.nameError(a, "el primer nombre") || WC.nameError(b, "el segundo nombre"); };
  let timer = 0;
  const refresh = () => {
    const bad = invalid(), [a, b] = names();
    $("#wc-text").value = WC.welcomeMessage(a || "…", b || "…", KIND);
    const wa = WC.waLink(w.couple_phone, $("#wc-text").value);
    if (wa && !bad) { $("#wc-wa").href = wa; $("#wc-wa").removeAttribute("aria-disabled"); } else { $("#wc-wa").removeAttribute("href"); $("#wc-wa").setAttribute("aria-disabled", "true"); }
    if (bad) return msg(bad, "err");
    msg("");
    WC.drawCanvas(canvas, WC.layout(a, b, KIND), 1);
  };
  form.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(refresh, 120); });
  refresh();

  const download = (blob, name) => { const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  const guard = () => { const bad = invalid(); if (bad) { msg(bad, "err"); return null; } return names(); };
  const busy = async (btn, label, fn) => { const old = btn.textContent; btn.disabled = true; btn.textContent = label; try { await fn(); } catch (e) { msg(errText(e), "err"); } finally { btn.disabled = false; btn.textContent = old; } };

  $("#wc-png").onclick = (e) => { const n = guard(); if (n) busy(e.currentTarget, "Preparando…", async () => download(await WC.pngBlob(WC.layout(...n, KIND)), WC.fileBase(...n, KIND) + ".png")); };
  $("#wc-pdf").onclick = (e) => { const n = guard(); if (n) busy(e.currentTarget, "Preparando…", async () => download(WC.pdfBlob(WC.layout(...n, KIND), { title: `${P.label} · ${n[0]} & ${n[1]}` }), WC.fileBase(...n, KIND) + ".pdf")); };
  if ($("#wc-share")) $("#wc-share").onclick = (e) => {
    const n = guard(); if (!n) return;
    busy(e.currentTarget, "Abriendo…", async () => {
      const file = new File([await WC.pngBlob(WC.layout(...n, KIND))], WC.fileBase(...n, KIND) + ".png", { type: "image/png" });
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

  form.onsubmit = (e) => {
    e.preventDefault(); const n = guard(); if (!n) return;
    busy($("#wc-gen"), "Generando…", async () => {
      const ops = WC.layout(...n, KIND), stamp = new Date().toISOString().replace(/[-:.]/g, "").replace("Z", "") + "-" + Math.random().toString(36).slice(2, 6);
      const base = `${w.id}/${KIND}/${stamp}-${WC.TEMPLATE_VERSION}`;
      const png = await WC.pngBlob(ops), pdf = WC.pdfBlob(ops, { title: `${P.label} · ${n[0]} & ${n[1]}` });
      const up1 = await sb.storage.from("pwe-private").upload(base + ".png", png, { contentType: "image/png", upsert: false });
      if (up1.error) throw up1.error;
      const up2 = await sb.storage.from("pwe-private").upload(base + ".pdf", pdf, { contentType: "application/pdf", upsert: false });
      if (up2.error) throw up2.error;
      const { error } = await sb.rpc("pwe_record_card", { wid: w.id, p_kind: KIND, p_name1: n[0], p_name2: n[1], p_version: WC.TEMPLATE_VERSION, p_png: base + ".png", p_pdf: base + ".pdf" });
      if (error) throw error;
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
