// Panel de Ceci · Presupuestos (se arman acá, se envían por link privado, WhatsApp o PDF)
import { sb, $, $$, esc, errText } from "../pwe-core.js?v=8";
import * as Q from "../quote.js?v=1";

const STATUS = { draft: ["Borrador", ""], sent: ["Enviado", "vigente"], accepted: ["Aceptado", "done"], declined: ["No avanzó", ""] };
const CURRENCIES = ["PYG", "USD", "BRL", "ARS", "EUR"];
const todayPlus = (d) => { const t = new Date(Date.now() + d * 86400000); return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(t); };
function money(v) {
  v = String(v ?? "").trim(); if (!v) return 0;
  v = v.replace(/\s/g, "");
  if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, "").replace(",", "."); else v = v.replace(/[.,](?=\d{3}(\D|$))/g, "");
  const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : NaN;
}
const fmtIn = (n, cur) => (n ? new Intl.NumberFormat("es-PY", { maximumFractionDigits: cur === "PYG" ? 0 : 2 }).format(n) : "");

export async function viewQuotes(shell, flash) {
  shell(`<p class="loading">Cargando presupuestos…</p>`);
  const { data, error } = await sb.from("pwe_quotes").select("*").order("created_at", { ascending: false });
  if (error) return shell(`<p class="msg err">${esc(errText(error))}</p>`);
  shell(`<header class="page-head"><div><p class="eyebrow">Presupuestos</p><h1>Propuestas para parejas</h1>
      <p class="muted">Armalos acá y envialos por WhatsApp con un link privado: la pareja ve la propuesta, cómo se vive Novios VIP y puede descargar el PDF.</p></div>
      <a class="btn" href="#presupuesto/nuevo">Nuevo presupuesto</a></header>
    <section class="card" style="overflow-x:auto">${data.length ? `<table class="table"><thead><tr><th>Pareja</th><th>Fecha</th><th>Quién toca</th><th style="text-align:right">Total</th><th>Estado</th><th>Vistas</th><th>Válido hasta</th></tr></thead><tbody>
      ${data.map((q) => { const t = Q.totals(q), dl = Q.daysLeft(q.valid_until), exp = dl !== null && dl < 0 && q.status === "sent";
        return `<tr data-q="${q.id}" tabindex="0"><td><b>${esc(Q.couple(q))}</b>${q.client_phone ? `<br><span class="muted">${esc(q.client_phone)}</span>` : ""}</td>
        <td>${esc(Q.fmtDay(q.event_date) || "—")}</td><td>${Q.isTeam(q) ? `Orpheo · ${esc(q.violinist_name || "a asignar")}` : "✦ Ceci (VIP)"}</td>
        <td style="text-align:right">${Q.fmtMoney(t.total, q.currency)}</td>
        <td><span class="st ${STATUS[q.status][1]}">${exp ? "Vencido" : STATUS[q.status][0]}</span></td>
        <td>${q.view_count ? `${q.view_count}<br><span class="muted">${new Intl.DateTimeFormat("es-PY", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Asuncion" }).format(new Date(q.viewed_at))}</span>` : "—"}</td>
        <td>${esc(Q.fmtDay(q.valid_until) || "—")}</td></tr>`; }).join("")}</tbody></table>`
      : `<p class="muted">Todavía no hay presupuestos. Creá el primero con “Nuevo presupuesto”.</p>`}</section>`);
  $$("tr[data-q]").forEach((r) => { r.onclick = () => (location.hash = "#presupuesto/" + r.dataset.q); r.onkeydown = (e) => e.key === "Enter" && r.click(); });
}

export async function viewQuote(id, shell, flash, { onConvert } = {}) {
  let q;
  if (id === "nuevo") q = { partner1: "", partner2: "", items: [{ label: "Ceremonia religiosa", detail: "", amount: "" }], discount: 0, currency: "PYG", deposit_pct: 30, valid_until: todayPlus(7), violinist: "ceci", status: "draft" };
  else {
    shell(`<p class="loading">Cargando presupuesto…</p>`);
    const r = await sb.from("pwe_quotes").select("*").eq("id", id).maybeSingle();
    if (r.error || !r.data) return shell(`<p class="msg err">${esc(r.error ? errText(r.error) : "No se encontró el presupuesto.")}</p>`);
    q = r.data;
  }
  const saved = !!q.id, link = saved ? Q.QUOTE_URL + q.token : "";
  shell(`<p><a href="#presupuestos" class="link-plain">← Presupuestos</a></p>
    <header class="page-head"><div><p class="eyebrow">${saved ? `Presupuesto · <span class="st ${STATUS[q.status][1]}">${STATUS[q.status][0]}</span>${q.view_count ? ` · visto ${q.view_count} ${q.view_count === 1 ? "vez" : "veces"}` : ""}` : "Nuevo presupuesto"}</p>
      <h1>${saved ? esc(Q.couple(q)) : "Propuesta musical"}</h1></div></header>
    <div class="grid g2 q-grid">
    <form class="card" id="qf" novalidate>
      <h2>Pareja y evento</h2>
      <div class="row2"><label class="f"><span>Integrante 1</span><input name="partner1" required maxlength="80" value="${esc(q.partner1)}"></label>
      <label class="f"><span>Integrante 2</span><input name="partner2" maxlength="80" value="${esc(q.partner2)}"></label></div>
      <div class="row2"><label class="f"><span>WhatsApp</span><input name="client_phone" inputmode="tel" maxlength="40" placeholder="0981 123 456" value="${esc(q.client_phone)}"></label>
      <label class="f"><span>Correo (opcional)</span><input name="client_email" type="email" maxlength="120" value="${esc(q.client_email)}"></label></div>
      <div class="row2"><label class="f"><span>Fecha de la boda</span><input name="event_date" type="date" value="${esc(q.event_date || "")}"></label>
      <label class="f"><span>Ciudad</span><input name="city" maxlength="80" value="${esc(q.city)}"></label></div>
      <label class="f"><span>Lugar</span><input name="venue" maxlength="120" value="${esc(q.venue)}"></label>
      <div class="row2"><label class="f"><span>¿Quién toca?</span><select name="violinist"><option value="ceci" ${q.violinist !== "equipo" ? "selected" : ""}>Ceci · Novios VIP</option><option value="equipo" ${q.violinist === "equipo" ? "selected" : ""}>Violinista de Orpheo</option></select></label>
      <label class="f"><span>Nombre de la violinista (Orpheo)</span><input name="violinist_name" maxlength="60" value="${esc(q.violinist_name)}"></label></div>
      <label class="f"><span>Nombre del paquete (opcional)</span><input name="package_name" maxlength="60" list="qpk" value="${esc(q.package_name)}"></label><datalist id="qpk"><option value="Signature"><option value="Ensemble"></datalist>

      <h2 style="margin-top:22px">Inversión</h2>
      <div id="items"></div>
      <p><button type="button" class="btn ghost sm" id="add">+ Agregar concepto</button></p>
      <div class="row3q"><label class="f"><span>Moneda</span><select name="currency">${CURRENCIES.map((c) => `<option ${c === q.currency ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      <label class="f"><span>Descuento</span><input name="discount" inputmode="decimal" value="${fmtIn(q.discount, q.currency)}" placeholder="0"></label>
      <label class="f"><span>Seña para reservar (%)</span><input name="deposit_pct" type="number" min="0" max="100" value="${q.deposit_pct ?? 30}"></label></div>
      <p class="q-sum" id="sum"></p>
      <label class="f"><span>Válido hasta</span><input name="valid_until" type="date" value="${esc(q.valid_until || "")}"></label>

      <h2 style="margin-top:22px">Mensaje y condiciones</h2>
      <label class="f"><span>Carta de presentación (la ve la pareja)</span><textarea name="intro" rows="5" maxlength="3000" placeholder="${esc(Q.defaultIntro(q))}">${esc(q.intro || "")}</textarea></label>
      <label class="f"><span>Condiciones</span><textarea name="notes" rows="3" maxlength="3000" placeholder="${esc(Q.DEFAULT_NOTES)}">${esc(q.notes || "")}</textarea></label>
      <div id="qm"></div>
      <p class="wc-actions"><button class="btn" type="submit">${saved ? "Guardar cambios" : "Guardar presupuesto"}</button></p>
    </form>
    <section class="card q-side">
      <h2>Enviar</h2>
      ${saved ? `<p class="muted">Link privado de la propuesta (solo lo ve quien lo tenga):</p>
        <p class="q-link"><a href="${esc(link)}&preview=1" target="_blank" rel="noopener">${esc(link)}</a></p>
        <div class="wc-actions" style="flex-direction:column;align-items:stretch">
          <a class="btn" id="qwa" target="_blank" rel="noopener">Enviar por WhatsApp</a>
          <button class="btn ghost" type="button" id="qcopy">Copiar link</button>
          <a class="btn ghost" href="${esc(link)}&preview=1" target="_blank" rel="noopener">Ver como la pareja</a>
          <button class="btn ghost" type="button" id="qpdf">Descargar PDF</button></div>
        <p class="muted" id="qwanote" style="margin-top:10px"></p>
        <h2 style="margin-top:24px">Estado</h2>
        <div class="wc-actions">${q.status !== "accepted" ? `<button class="btn sm" type="button" data-st="accepted">Marcar aceptado</button>` : ""}${q.status !== "declined" ? `<button class="btn ghost sm" type="button" data-st="declined">No avanzó</button>` : ""}${q.status !== "sent" && q.status !== "draft" ? `<button class="btn ghost sm" type="button" data-st="sent">Volver a “Enviado”</button>` : ""}</div>
        ${q.wedding_id ? `<p style="margin-top:14px"><a class="btn ghost sm" href="#boda/${q.wedding_id}">Ver la ficha de la boda →</a></p>`
          : q.status === "accepted" ? `<p style="margin-top:14px"><button class="btn" type="button" id="qconv">Crear la ficha de la boda</button></p><p class="muted">Se completa con los datos del presupuesto; después das acceso a Novios VIP como siempre.</p>` : ""}
        ${q.status === "draft" ? `<p class="msg" style="margin-top:14px">Es un borrador: la pareja todavía no puede abrir el link. Se activa al enviarlo por WhatsApp o al copiar el link.</p>` : ""}`
      : `<p class="muted">Guardá el presupuesto para generar el link privado, el PDF y el mensaje de WhatsApp.</p>`}
    </section></div>`);

  const form = $("#qf");
  const rows = () => $$(".q-item", form).map((r) => ({ label: $(".ql", r).value.trim(), detail: $(".qd", r).value.trim(), amount: money($(".qa", r).value) }));
  const drawItems = (items) => {
    $("#items").innerHTML = items.map((i, n) => `<div class="q-item"><div class="row2"><label class="f"><span>Concepto</span><input class="ql" list="qsv" maxlength="80" value="${esc(i.label)}"></label>
      <label class="f"><span>Monto</span><input class="qa" inputmode="decimal" value="${typeof i.amount === "number" ? fmtIn(i.amount, form.currency.value) : esc(i.amount || "")}" placeholder="0"></label></div>
      <label class="f"><span>Detalle (opcional)</span><input class="qd" maxlength="200" value="${esc(i.detail)}" placeholder="Ej.: entradas, firmas y salida"></label>
      <button type="button" class="link q-del" data-del="${n}">Quitar</button></div>`).join("") + `<datalist id="qsv">${Q.SERVICE_PRESETS.map((s) => `<option value="${esc(s)}">`).join("")}</datalist>`;
    $$("[data-del]", form).forEach((b) => (b.onclick = () => { const it = rows(); it.splice(+b.dataset.del, 1); drawItems(it.length ? it : [{ label: "", detail: "", amount: "" }]); sum(); }));
  };
  const read = () => {
    const fd = new FormData(form), items = rows().filter((i) => i.label);
    return { partner1: fd.get("partner1").trim(), partner2: fd.get("partner2").trim(), client_phone: fd.get("client_phone").trim() || null, client_email: fd.get("client_email").trim() || null,
      event_date: fd.get("event_date") || null, city: fd.get("city").trim() || null, venue: fd.get("venue").trim() || null,
      violinist: fd.get("violinist") === "equipo" ? "equipo" : "ceci", violinist_name: fd.get("violinist") === "equipo" ? fd.get("violinist_name").trim() || null : null,
      package_name: fd.get("package_name").trim() || null, items, discount: money(fd.get("discount")), currency: fd.get("currency"),
      deposit_pct: Math.max(0, Math.min(100, parseInt(fd.get("deposit_pct") || "0", 10) || 0)), valid_until: fd.get("valid_until") || null,
      intro: fd.get("intro").trim() || null, notes: fd.get("notes").trim() || null };
  };
  const sum = () => { const d = read(); if (d.items.some((i) => Number.isNaN(i.amount)) || Number.isNaN(d.discount)) return ($("#sum").innerHTML = `<span class="err">Revisá los montos: usá solo números.</span>`);
    const t = Q.totals(d); $("#sum").innerHTML = `Total <b>${Q.fmtMoney(t.total, d.currency)}</b>${d.deposit_pct ? ` · seña ${Q.fmtMoney(t.deposit, d.currency)} · saldo ${Q.fmtMoney(t.balance, d.currency)}` : ""}`; };
  drawItems(q.items?.length ? q.items : [{ label: "", detail: "", amount: "" }]);
  $("#add").onclick = () => { drawItems([...rows(), { label: "", detail: "", amount: "" }]); sum(); $$(".ql", form).pop().focus(); };
  form.addEventListener("input", sum); sum();

  form.onsubmit = async (e) => {
    e.preventDefault(); const d = read(), msg = (t) => ($("#qm").innerHTML = `<p class="msg err">${esc(t)}</p>`);
    if (!d.partner1) return msg("Escribí al menos el nombre de un integrante.");
    if (!d.items.length) return msg("Agregá al menos un concepto con su monto.");
    if (d.items.some((i) => Number.isNaN(i.amount)) || Number.isNaN(d.discount)) return msg("Revisá los montos: usá solo números.");
    const b = e.submitter; b.disabled = true;
    const r = saved ? await sb.from("pwe_quotes").update({ ...d, updated_at: new Date().toISOString() }).eq("id", q.id).select().single()
                    : await sb.from("pwe_quotes").insert(d).select().single();
    b.disabled = false;
    if (r.error) return msg(errText(r.error));
    if (saved) { await viewQuote(q.id, shell, flash, { onConvert }); flash("Cambios guardados. El link ya muestra la versión nueva."); }
    else { location.hash = "#presupuesto/" + r.data.id; setTimeout(() => flash("Presupuesto guardado. Ya podés enviarlo."), 200); }
  };
  if (!saved) return;

  const markSent = async () => { if (q.status === "draft") { await sb.from("pwe_quotes").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", q.id); q.status = "sent"; } };
  const wa = Q.whatsappToCouple(q, q.client_phone);
  if (wa.url) $("#qwa").href = wa.url; else { $("#qwa").removeAttribute("href"); $("#qwa").setAttribute("aria-disabled", "true"); $("#qwanote").textContent = "Cargá el WhatsApp de la pareja y guardá para enviarlo directo. Mientras, podés copiar el link."; }
  $("#qwa").onclick = (e) => { if (!wa.url) return e.preventDefault(); markSent().then(() => setTimeout(() => viewQuote(q.id, shell, flash, { onConvert }), 800)); };
  $("#qcopy").onclick = async (e) => {
    const btn = e.currentTarget; try { await navigator.clipboard.writeText(wa.text); btn.textContent = "Mensaje y link copiados"; } catch { btn.textContent = "No se pudo copiar"; }
    await markSent(); setTimeout(() => (btn.textContent = "Copiar link"), 2500);
  };
  $("#qpdf").onclick = async (e) => {
    const btn = e.currentTarget, old = btn.textContent; btn.disabled = true; btn.textContent = "Preparando…";
    try { const blob = await Q.quotePdf(q, { url: link }); const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = Q.pdfName(q); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
    catch (err) { flash(errText(err), "err"); } finally { btn.disabled = false; btn.textContent = old; }
  };
  $$("[data-st]").forEach((b) => (b.onclick = async () => {
    const { error } = await sb.from("pwe_quotes").update({ status: b.dataset.st, decided_at: b.dataset.st === "sent" ? null : new Date().toISOString() }).eq("id", q.id);
    if (error) return flash(errText(error), "err");
    viewQuote(q.id, shell, flash, { onConvert });
  }));
  if ($("#qconv")) $("#qconv").onclick = () => onConvert?.(q);
}
