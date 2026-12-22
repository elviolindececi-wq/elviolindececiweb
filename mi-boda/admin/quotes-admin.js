// Panel de Ceci · Presupuestos (bodas, XV años, corporativos) + CRM de seguimiento
import { sb, $, $$, esc, errText } from "../pwe-core.js?v=11";
import * as Q from "../quote.js?v=10";
import { mergeContent, contentTypeOf, packagesAsOptions, INSTRUMENTS, fill } from "../proposal-content.js?v=4";
import { pkgCard, bindPkgs, readPkgs, newCustom, linesDatalist } from "./pkg-editor.js?v=6";

export async function contentFor(eventType) {
  const t = contentTypeOf(eventType), r = await sb.from("pwe_content").select("data").eq("event_type", t).maybeSingle();
  return mergeContent(t, r.data?.data);
}

const STATUS = { draft: ["Borrador", ""], sent: ["Enviado", "vigente"], accepted: ["Vendido", "done"], declined: ["Perdido", ""] };
const CURRENCIES = ["PYG", "USD", "BRL", "ARS", "EUR"];
const LOST = ["Precio", "Fecha ocupada", "Eligió otro proveedor", "Cambió de planes", "No respondió"];
const tz = "America/Asuncion";
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
const todayPlus = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(Date.now() + d * 86400000));
const short = (iso) => new Intl.DateTimeFormat("es-PY", { day: "numeric", month: "short", timeZone: tz }).format(new Date(iso));
function money(v) {
  v = String(v ?? "").trim(); if (!v) return 0;
  v = v.replace(/\s/g, "");
  if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, "").replace(",", "."); else v = v.replace(/[.,](?=\d{3}(\D|$))/g, "");
  const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : NaN;
}
const fmtIn = (n, cur) => (n ? new Intl.NumberFormat("es-PY", { maximumFractionDigits: cur === "PYG" ? 0 : 2 }).format(n) : "");
const evChip = (q) => `<span class="chip">${esc(Q.EVENT_TYPES[Q.evType(q)])}</span>`;
const waNum = (p) => { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); else if (d.startsWith("0")) d = "595" + d.slice(1); return d; };

// ---------- Datos para el CRM
async function loadAll() {
  const [qs, qp, wp] = await Promise.all([
    sb.from("pwe_quotes").select("*").order("created_at", { ascending: false }),
    sb.from("pwe_quote_payments").select("quote_id,amount"),
    sb.from("pwe_payments").select("wedding_id,amount"),
  ]);
  if (qs.error) throw qs.error;
  const paidQ = {}, paidW = {};
  (qp.data || []).forEach((p) => (paidQ[p.quote_id] = (paidQ[p.quote_id] || 0) + Number(p.amount)));
  (wp.data || []).forEach((p) => (paidW[p.wedding_id] = (paidW[p.wedding_id] || 0) + Number(p.amount)));
  return qs.data.map((q) => ({ ...q, _value: Q.quoteValue(q), _paid: (paidQ[q.id] || 0) + (q.wedding_id ? paidW[q.wedding_id] || 0 : 0) }));
}
function stage(q) {
  if (q.status === "accepted") return "won";
  if (q.status === "declined") return "lost";
  if (q.status === "draft") return "draft";
  const dl = Q.daysLeft(q.valid_until);
  return dl !== null && dl < 0 ? "expired" : "open";
}
function followUp(q) {
  const st = stage(q); if (st !== "open" && st !== "expired") return null;
  if (q.next_action_on && q.next_action_on <= today()) return { lvl: 2, txt: q.next_action || "Seguimiento pendiente" };
  if (st === "expired") return { lvl: 2, txt: "La propuesta venció: ofrecé actualizarla" };
  if (!q.view_count && q.sent_at && Date.now() - new Date(q.sent_at) > 2 * 86400000) return { lvl: 1, txt: "No abrió la propuesta: escribile de nuevo" };
  if (q.view_count && q.viewed_at && Date.now() - new Date(q.viewed_at) > 2 * 86400000) return { lvl: 1, txt: `La vio ${q.view_count} ${q.view_count === 1 ? "vez" : "veces"} y no respondió` };
  return null;
}

// ---------- Lista de presupuestos
export async function viewQuotes(shell, flash) {
  shell(`<p class="loading">Cargando presupuestos…</p>`);
  let data; try { data = await loadAll(); } catch (e) { return shell(`<p class="msg err">${esc(errText(e))}</p>`); }
  const filt = sessionStorage.getItem("q_filter") || "all";
  const match = (q, k) => (k === "all" ? true : k === "follow" ? !!followUp(q) : stage(q) === k);
  const rows = data.filter((q) => match(q, filt));
  const tabs = [["all", "Todos"], ["follow", "Para seguir"], ["open", "Abiertos"], ["won", "Vendidos"], ["lost", "Perdidos"], ["expired", "Vencidos"], ["draft", "Borradores"]];
  shell(`<header class="page-head"><div><p class="eyebrow">Presupuestos</p><h1>Propuestas</h1>
      <p class="muted">Bodas, XV años y corporativos. Se envían por WhatsApp con un link privado y se siguen desde el <a href="#crm">tablero comercial</a>.</p></div>
      <a class="btn" href="#presupuesto/nuevo">Nuevo presupuesto</a></header>
    <div class="q-filters">${tabs.map(([k, l]) => `<button type="button" data-f="${k}" class="${filt === k ? "on" : ""}">${l} <b>${data.filter((q) => match(q, k)).length}</b></button>`).join("")}</div>
    <section class="card" style="overflow-x:auto">${rows.length ? `<table class="table"><thead><tr><th>Cliente</th><th>Evento</th><th>Fecha</th><th style="text-align:right">Valor</th><th>Estado</th><th>Vistas</th><th>Próxima acción</th><th></th></tr></thead><tbody>
      ${rows.map((q) => { const f = followUp(q), st = stage(q);
        return `<tr data-q="${q.id}" tabindex="0"><td><a class="q-name" href="#presupuesto/${q.id}"><b>${esc(Q.couple(q))}</b></a>${q.client_phone ? `<br><span class="muted">${esc(q.client_phone)}</span>` : ""}</td>
        <td>${evChip(q)}<br><span class="muted">${Q.isTeam(q) ? `Equipo · ${esc(q.violinist_name || "a asignar")}` : "Ceci"}</span></td><td>${esc(Q.fmtDay(q.event_date) || "—")}</td>
        <td style="text-align:right">${Q.fmtMoney(q._value, q.currency)}${st === "won" ? `<br><span class="muted">cobrado ${Q.fmtMoney(q._paid, q.currency)}</span>` : ""}</td>
        <td><span class="st ${STATUS[q.status][1]}">${st === "expired" ? "Vencido" : STATUS[q.status][0]}</span></td>
        <td>${q.view_count ? `${q.view_count}<br><span class="muted">${short(q.viewed_at)}</span>` : "—"}</td>
        <td>${f ? `<span class="fu l${f.lvl}">${esc(f.txt)}</span>` : q.next_action_on ? `<span class="muted">${esc(Q.fmtDay(q.next_action_on))}${q.next_action ? " · " + esc(q.next_action) : ""}</span>` : "—"}</td>
        <td style="text-align:right;white-space:nowrap"><a class="btn ghost sm" href="#presupuesto/${q.id}">Abrir y editar</a></td></tr>`; }).join("")}</tbody></table>`
      : `<p class="muted">${data.length ? "No hay presupuestos en este filtro." : "Todavía no hay presupuestos. Creá el primero con “Nuevo presupuesto”."}</p>`}</section>`);
  $$("[data-f]").forEach((b) => (b.onclick = () => { sessionStorage.setItem("q_filter", b.dataset.f); viewQuotes(shell, flash); }));
  $$("tr[data-q]").forEach((r) => { r.onclick = () => (location.hash = "#presupuesto/" + r.dataset.q); r.onkeydown = (e) => e.key === "Enter" && r.click(); });
}

// ---------- Tablero comercial (CRM)
export async function viewCrm(shell, flash) {
  shell(`<p class="loading">Cargando tablero…</p>`);
  let data; try { data = await loadAll(); } catch (e) { return shell(`<p class="msg err">${esc(errText(e))}</p>`); }
  const per = sessionStorage.getItem("crm_per") || "year", ty = sessionStorage.getItem("crm_type") || "all", cur = "PYG";
  const t = today(), y = t.slice(0, 4), m = t.slice(0, 7);
  const inPer = (q) => { const d = (q.sent_at || q.created_at || "").slice(0, 10); return per === "all" || (per === "month" && d.startsWith(m)) || (per === "year" && d.startsWith(y)) || (per === "90" && d >= todayPlus(-90)); };
  const sown = data.filter((q) => q.status !== "draft" && inPer(q) && (ty === "all" || Q.evType(q) === ty) && (q.currency || "PYG") === cur);
  const won = sown.filter((q) => q.status === "accepted"), lost = sown.filter((q) => q.status === "declined"), open = sown.filter((q) => ["open", "expired"].includes(stage(q)));
  const sum = (a, f) => a.reduce((s, q) => s + f(q), 0);
  const S = sum(sown, (q) => q._value), V = sum(won, (q) => q._value), C = sum(won, (q) => Math.min(q._paid, q._value)), P = Math.max(V - C, 0);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const byType = Object.keys(Q.EVENT_TYPES).map((k) => { const s = sown.filter((q) => Q.evType(q) === k), w = s.filter((q) => q.status === "accepted"); return [k, s.length, w.length, sum(w, (q) => q._value)]; }).filter((r) => r[1]);
  const bySrc = {}; sown.forEach((q) => { const k = q.source || "Sin dato"; bySrc[k] = bySrc[k] || [0, 0, 0]; bySrc[k][0]++; if (q.status === "accepted") { bySrc[k][1]++; bySrc[k][2] += q._value; } });
  const lostWhy = {}; lost.forEach((q) => { const k = q.lost_reason || "Sin dato"; lostWhy[k] = (lostWhy[k] || 0) + 1; });
  const follow = data.filter((q) => followUp(q)).sort((a, b) => followUp(b).lvl - followUp(a).lvl);
  const owing = data.filter((q) => q.status === "accepted" && q._value - q._paid > 0).sort((a, b) => ((a.event_date || "9") < (b.event_date || "9") ? -1 : 1));
  const kpi = (label, value, sub = "") => `<div class="kpi"><span>${label}</span><b>${value}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
  shell(`<header class="page-head"><div><p class="eyebrow">CRM</p><h1>Tablero comercial</h1>
      <p class="muted">Siembra (propuestas enviadas), ventas, cobros y saldos, en guaraníes. El período se cuenta por la fecha de envío.</p></div>
      <div class="crm-filters"><select id="per" aria-label="Período"><option value="month">Este mes</option><option value="90">Últimos 90 días</option><option value="year">Este año</option><option value="all">Todo</option></select>
      <select id="ty" aria-label="Tipo de evento"><option value="all">Todos los eventos</option>${Object.entries(Q.EVENT_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div></header>
    <div class="kpis">
      ${kpi("Siembra", sown.length, "propuestas enviadas")}
      ${kpi("Total sembrado", Q.fmtMoney(S, cur), `${open.length} abiertas · ${Q.fmtMoney(sum(open, (q) => q._value), cur)}`)}
      ${kpi("Ventas", won.length, `${lost.length} ${lost.length === 1 ? "perdida" : "perdidas"}`)}
      ${kpi("Ratio de cierre", pct(won.length, sown.length) + " %", `${pct(V, S)} % del monto sembrado`)}
      ${kpi("Total vendido", Q.fmtMoney(V, cur), won.length ? `ticket promedio ${Q.fmtMoney(V / won.length, cur)}` : "")}
      ${kpi("Cobrado", Q.fmtMoney(C, cur), `${pct(C, V)} % de lo vendido`)}
      ${kpi("Saldos por cobrar", Q.fmtMoney(P, cur), "de las ventas del período")}
    </div>
    <div class="crm-funnel"><div style="width:100%"><span>Sembrado</span><b>${Q.fmtMoney(S, cur)}</b></div><div style="width:${Math.max(pct(V, S), 8)}%"><span>Vendido</span><b>${Q.fmtMoney(V, cur)}</b></div><div style="width:${Math.max(pct(C, S), 8)}%"><span>Cobrado</span><b>${Q.fmtMoney(C, cur)}</b></div></div>
    <div class="grid g2" style="margin-top:22px;align-items:start">
      <section class="card"><h2>Para seguir hoy</h2>${follow.length ? `<ul class="crm-list">${follow.slice(0, 12).map((q) => `<li><a href="#presupuesto/${q.id}"><b>${esc(Q.couple(q))}</b></a> ${evChip(q)}<span class="fu l${followUp(q).lvl}">${esc(followUp(q).txt)}</span>${q.client_phone ? `<a class="link" target="_blank" rel="noopener" href="https://wa.me/${esc(waNum(q.client_phone))}">WhatsApp</a>` : ""}</li>`).join("")}</ul>` : `<p class="muted">Nada pendiente.</p>`}</section>
      <section class="card" style="overflow-x:auto"><h2>Saldos por cobrar</h2>${owing.length ? `<table class="table"><thead><tr><th>Cliente</th><th>Evento</th><th style="text-align:right">Cobrado</th><th style="text-align:right">Saldo</th></tr></thead><tbody>
        ${owing.map((q) => `<tr data-q="${q.id}"><td><a href="#presupuesto/${q.id}">${esc(Q.couple(q))}</a></td><td style="white-space:nowrap">${q.event_date ? new Date(q.event_date + "T12:00:00Z").toLocaleDateString("es-PY", { day: "2-digit", month: "2-digit", year: "2-digit", timeZone: "UTC" }) : "—"}</td><td style="text-align:right;white-space:nowrap">${Q.fmtMoney(q._paid, q.currency)}</td><td style="text-align:right;white-space:nowrap"><b>${Q.fmtMoney(q._value - q._paid, q.currency)}</b></td></tr>`).join("")}</tbody></table>` : `<p class="muted">No hay saldos pendientes.</p>`}</section>
      <section class="card"><h2>Por tipo de evento</h2>${byType.length ? `<table class="table"><thead><tr><th>Evento</th><th>Sembradas</th><th>Vendidas</th><th>Ratio</th><th style="text-align:right">Vendido</th></tr></thead><tbody>
        ${byType.map(([k, s, w, wv]) => `<tr><td>${Q.EVENT_TYPES[k]}</td><td>${s}</td><td>${w}</td><td>${pct(w, s)} %</td><td style="text-align:right">${Q.fmtMoney(wv, cur)}</td></tr>`).join("")}</tbody></table>` : `<p class="muted">Sin datos en este período.</p>`}</section>
      <section class="card"><h2>Por origen del contacto</h2>${Object.keys(bySrc).length ? `<table class="table"><thead><tr><th>Origen</th><th>Sembradas</th><th>Vendidas</th><th>Ratio</th><th style="text-align:right">Vendido</th></tr></thead><tbody>
        ${Object.entries(bySrc).sort((a, b) => b[1][0] - a[1][0]).map(([k, [s, w, v]]) => `<tr><td>${esc(k)}</td><td>${s}</td><td>${w}</td><td>${pct(w, s)} %</td><td style="text-align:right">${Q.fmtMoney(v, cur)}</td></tr>`).join("")}</tbody></table>` : `<p class="muted">Sin datos en este período.</p>`}
        ${Object.keys(lostWhy).length ? `<h3 style="margin-top:18px">Por qué se perdieron</h3><p class="muted">${Object.entries(lostWhy).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)}: ${n}`).join(" · ")}</p>` : ""}</section>
    </div>
    ${data.some((q) => (q.currency || "PYG") !== "PYG") ? `<p class="muted" style="margin-top:12px">Los presupuestos en otras monedas no se suman en este tablero.</p>` : ""}`);
  $("#per").value = per; $("#ty").value = ty;
  $("#per").onchange = (e) => { sessionStorage.setItem("crm_per", e.target.value); viewCrm(shell, flash); };
  $("#ty").onchange = (e) => { sessionStorage.setItem("crm_type", e.target.value); viewCrm(shell, flash); };
  $$("tr[data-q]").forEach((r) => (r.onclick = () => (location.hash = "#presupuesto/" + r.dataset.q)));
}

// ---------- Editor
export async function viewQuote(id, shell, flash, { onConvert } = {}) {
  let q, pays = [], wedPaid = 0;
  if (id === "nuevo") {
    const ty = sessionStorage.getItem("q_new_type") || "boda";
    q = { event_type: ty, partner1: "", partner2: "", items: packagesAsOptions(await contentFor(ty)), discount: 0, currency: "PYG", deposit_pct: 50, valid_until: todayPlus(15), violinist: ty === "boda" ? "ceci" : "equipo", status: "draft" };
  } else {
    shell(`<p class="loading">Cargando presupuesto…</p>`);
    const r = await sb.from("pwe_quotes").select("*").eq("id", id).maybeSingle();
    if (r.error || !r.data) return shell(`<p class="msg err">${esc(r.error ? errText(r.error) : "No se encontró el presupuesto.")}</p>`);
    q = r.data;
    const p = await sb.from("pwe_quote_payments").select("*").eq("quote_id", q.id).order("paid_on"); pays = p.data || [];
    if (q.wedding_id) { const w = await sb.from("pwe_payments").select("amount").eq("wedding_id", q.wedding_id); wedPaid = (w.data || []).reduce((a, x) => a + Number(x.amount), 0); }
  }
  const saved = !!q.id, link = saved ? Q.QUOTE_URL + q.token : "", ty = Q.evType(q), cur = q.currency || "PYG";
  const opts = Q.optionsOf(q), sold = Q.quoteValue(q), paid = pays.reduce((a, x) => a + Number(x.amount), 0) + wedPaid;
  const content = await contentFor(ty);
  const rawOpts = (q.items || []).filter((i) => i && i.kind === "option");
  const savedKeys = new Set(rawOpts.map((o) => o.key));
  const pkList = [...(saved ? rawOpts.map((o) => ({ ...Q.optionsOf({ items: [o] })[0], key: o.key, _on: true })) : packagesAsOptions(content).map((o) => ({ ...o, _on: true }))),
    ...(saved ? packagesAsOptions(content).filter((o) => !savedKeys.has(o.key)).map((o) => ({ ...o, featured: false, _on: false })) : [])];
  const instVocab = [...new Set([...(content.amedida.instruments || []), ...INSTRUMENTS])];
  const hasPk = pkList.length > 0;
  const nameLbl = ty === "boda" ? ["Integrante 1", "Integrante 2"] : ty === "xv" ? ["Quinceañera", "Contacto (mamá, papá…)"] : ["Empresa o cliente", "Persona de contacto"];
  shell(`<p><a href="#presupuestos" class="link-plain">← Presupuestos</a> · <a href="#crm" class="link-plain">Tablero comercial</a></p>
    <header class="page-head"><div><p class="eyebrow">${saved ? `${esc(Q.EVENT_TYPES[ty])} · <span class="st ${STATUS[q.status][1]}">${STATUS[q.status][0]}</span>${q.view_count ? ` · visto ${q.view_count} ${q.view_count === 1 ? "vez" : "veces"}` : ""}` : "Nuevo presupuesto"}</p>
      <h1>${saved ? esc(Q.couple(q)) : "Propuesta musical"}</h1></div></header>
    <div class="grid g2 q-grid">
    <form class="card" id="qf" novalidate>
      <h2>Cliente y evento</h2>
      <div class="seg q-type" role="radiogroup" aria-label="Tipo de evento">${Object.entries(Q.EVENT_TYPES).map(([k, v]) => `<button type="button" data-ty="${k}" class="${ty === k ? "on" : ""}" aria-pressed="${ty === k}">${v}</button>`).join("")}</div>
      <div class="row2"><label class="f"><span>${nameLbl[0]}</span><input name="partner1" required maxlength="80" value="${esc(q.partner1)}"></label>
      <label class="f"><span>${nameLbl[1]}${ty === "boda" ? "" : " (opcional)"}</span><input name="partner2" maxlength="80" value="${esc(q.partner2)}"></label></div>
      <div class="row2"><label class="f"><span>WhatsApp</span><input name="client_phone" inputmode="tel" maxlength="40" placeholder="0981 123 456" value="${esc(q.client_phone)}"></label>
      <label class="f"><span>Correo (opcional)</span><input name="client_email" type="email" maxlength="120" value="${esc(q.client_email)}"></label></div>
      <div class="row2"><label class="f"><span>Fecha del evento</span><input name="event_date" type="date" value="${esc(q.event_date || "")}"></label>
      <label class="f"><span>Ciudad</span><input name="city" maxlength="80" value="${esc(q.city)}"></label></div>
      <label class="f"><span>Lugar</span><input name="venue" maxlength="120" value="${esc(q.venue)}"></label>
      <div class="row2"><label class="f"><span>¿Quién toca?</span><select name="violinist"><option value="ceci" ${q.violinist !== "equipo" ? "selected" : ""}>Ceci${ty === "boda" ? " · Novios de Ceci" : ""}</option><option value="equipo" ${q.violinist === "equipo" ? "selected" : ""}>Violinista del equipo${ty === "boda" ? " (Orpheo)" : ""}</option></select></label>
      <label class="f"><span>Nombre de la violinista (equipo)</span><input name="violinist_name" maxlength="60" value="${esc(q.violinist_name)}"></label></div>
      <label class="f"><span>¿Cómo llegó?</span><input name="source" maxlength="40" list="qsrc" value="${esc(q.source)}" placeholder="Instagram, referido…"></label><datalist id="qsrc">${Q.SOURCES.map((s) => `<option value="${esc(s)}">`).join("")}</datalist>

      <h2 style="margin-top:22px">Experiencias para elegir</h2>
      <p class="muted" style="margin-top:-6px">El cliente ve estos paquetes lado a lado, con su seña. Marcá cuáles mostrar, ajustá nombre, precio, instrumentos y qué incluye, y elegí cuál recomendás. Los paquetes base se editan en “Contenido de propuestas”.</p>
      <div id="opts">${pkList.map((p) => pkgCard(p, { cur, instruments: instVocab, withShow: true })).join("")}</div>${linesDatalist()}
      <p><button type="button" class="btn ghost sm" id="addpk">+ Paquete a medida</button></p>

      <h2 style="margin-top:22px">Propuesta cerrada${hasPk ? " (opcional)" : ""}</h2>
      <p class="muted" style="margin-top:-6px">Conceptos que suman un total (un paquete a medida o adicionales).</p>
      <div id="items"></div>
      <p><button type="button" class="btn ghost sm" id="add">+ Agregar concepto</button></p>
      <div class="row3q"><label class="f"><span>Moneda</span><select name="currency">${CURRENCIES.map((c) => `<option ${c === cur ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      <label class="f"><span>Descuento</span><input name="discount" inputmode="decimal" value="${fmtIn(q.discount, cur)}" placeholder="0"></label>
      <label class="f"><span>Seña (%)</span><input name="deposit_pct" type="number" min="0" max="100" value="${q.deposit_pct ?? 50}"></label></div>
      <p class="q-sum" id="sum"></p>
      <label class="f"><span>Válido hasta</span><input name="valid_until" type="date" value="${esc(q.valid_until || "")}"></label>

      <h2 style="margin-top:22px">Diseño del PDF</h2>
      <p class="muted" style="margin-top:-6px">El link siempre muestra la propuesta nueva. Esto elige cómo sale el PDF que se descarga.</p>
      <div class="q-style">${Object.entries(Q.PDF_STYLES).map(([k, l]) => `<label class="q-sty ${k}"><input type="radio" name="pdf_style" value="${k}" ${Q.styleOf(q) === k ? "checked" : ""}><span class="sw"></span><b>${esc(l)}</b><small>${k === "v3" ? "Igual que la página: beige, fotos de parejas, paquetes lado a lado." : k === "deck" ? "Como la presentación: azul noche, cintas doradas." : "Carta de Ceci en beige, una página A4."}</small></label>`).join("")}</div>

      <h2 style="margin-top:22px">Textos</h2>
      <label class="f"><span>Carta para el cliente (vacía = la carta base de “Contenido de propuestas”)</span><textarea name="intro" rows="5" maxlength="3000" placeholder="${esc(fill(content.carta.text, { p1: q.partner1 || "[nombre]", p2: q.partner2 || "[nombre]", nombres: Q.couple(q), fecha: q.event_date ? Q.fmtDay(q.event_date) : "su fecha" }))}">${esc(q.intro || "")}</textarea></label>
      <label class="f"><span>Observaciones (opcional, se muestran en la propuesta y en el PDF)</span><textarea name="observations" rows="4" maxlength="3000" placeholder="Ej.: Incluye traslado a San Bernardino. El ensayo previo se coordina con la planner.">${esc(q.observations || "")}</textarea></label>
      <label class="f"><span>Importante (una condición por línea)</span><textarea name="notes" rows="5" maxlength="3000" placeholder="${esc(Q.defaultNotes(q))}">${esc(q.notes || "")}</textarea></label>

      <h2 style="margin-top:22px">Seguimiento</h2>
      <div class="row2"><label class="f"><span>Próxima acción (fecha)</span><input name="next_action_on" type="date" value="${esc(q.next_action_on || "")}"></label>
      <label class="f"><span>¿Qué hay que hacer?</span><input name="next_action" maxlength="200" value="${esc(q.next_action)}" placeholder="Llamar para resolver dudas"></label></div>
      <div id="qm"></div>
      <p class="wc-actions"><button class="btn" type="submit">${saved ? "Guardar cambios" : "Guardar presupuesto"}</button></p>
    </form>
    <section class="card q-side">
      <h2>Enviar</h2>
      ${saved ? `<p class="muted">Link privado de la propuesta:</p>
        <p class="q-link"><a href="${esc(link)}&preview=1" target="_blank" rel="noopener">${esc(link)}</a></p>
        <div class="wc-actions" style="flex-direction:column;align-items:stretch">
          <a class="btn" id="qwa" target="_blank" rel="noopener">Enviar por WhatsApp</a>
          <button class="btn ghost" type="button" id="qcopy">Copiar mensaje con link</button>
          <a class="btn ghost" href="${esc(link)}&preview=1" target="_blank" rel="noopener">Ver como el cliente</a>
          <button class="btn ghost" type="button" id="qpdf">Descargar PDF</button>
          <p class="muted" style="text-align:center;margin:0;font-size:.8rem">o en otro estilo: ${Object.keys(Q.PDF_STYLES).filter((k) => k !== Q.styleOf(q)).map((k) => `<button class="link" type="button" data-pdfst="${k}">${k === "v3" ? "actual" : k === "deck" ? "presentación" : "carta beige"}</button>`).join(" · ")}</p></div>
        <p class="muted" id="qwanote" style="margin-top:10px"></p>
        <h2 style="margin-top:24px">Resultado</h2>
        ${q.status === "accepted" ? `<p>Vendido: <b>${Q.fmtMoney(sold, cur)}</b>${q.accepted_label ? ` · ${esc(q.accepted_label)}` : ""}</p>` : q.status === "declined" ? `<p>Perdido${q.lost_reason ? `: ${esc(q.lost_reason)}` : ""}</p>` : ""}
        ${q.status !== "accepted" && q.status !== "declined" ? `<form id="winf" class="q-win"><label class="f"><span>¿Qué eligieron?</span><select name="pick">
            ${opts.map((o, i) => `<option value="o${i}" ${o.featured ? "selected" : ""}>${esc(Q.optionLabel(o))} · ${Q.fmtMoney(o.amount, cur)}</option>`).join("")}
            ${Q.totals(q).total ? `<option value="total">Propuesta cerrada · ${Q.fmtMoney(Q.totals(q).total, cur)}</option>` : ""}<option value="otro">Otro monto</option></select></label>
          <label class="f" id="winamt" ${opts.length || Q.totals(q).total ? "hidden" : ""}><span>Monto vendido</span><input name="amount" inputmode="decimal"></label>
          <button class="btn sm" type="submit">Marcar vendido</button></form>
          <form id="lostf" class="q-win"><label class="f"><span>Si no avanzó, ¿por qué?</span><input name="reason" maxlength="200" list="qlost" placeholder="Precio, fecha ocupada…"></label><datalist id="qlost">${LOST.map((s) => `<option value="${esc(s)}">`).join("")}</datalist>
          <button class="btn ghost sm" type="submit">Marcar perdido</button></form>` : `<p><button class="btn ghost sm" type="button" id="reopen">Volver a “Enviado”</button></p>`}
        ${q.status === "accepted" ? `
          <h2 style="margin-top:24px">Cobros</h2>
          <dl class="fees-dl"><dt>Vendido</dt><dd>${Q.fmtMoney(sold, cur)}</dd><dt>Cobrado</dt><dd>${Q.fmtMoney(paid, cur)}</dd><dt class="due">Saldo</dt><dd class="due">${Q.fmtMoney(Math.max(sold - paid, 0), cur)}</dd></dl>
          ${wedPaid ? `<p class="muted">Incluye ${Q.fmtMoney(wedPaid, cur)} cargados en la ficha de la boda.</p>` : ""}
          ${pays.length ? `<ul class="crm-list">${pays.map((x) => `<li><span>${esc(Q.fmtDay(x.paid_on))} · ${esc(x.concept)}${x.method ? " · " + esc(x.method) : ""}</span><b>${Q.fmtMoney(x.amount, cur)}</b><button class="link" type="button" data-delpay="${x.id}">Borrar</button></li>`).join("")}</ul>` : ""}
          ${q.wedding_id ? `<p class="muted">Como tiene ficha de boda, los pagos se cargan en su pestaña “Pagos” (así la pareja los ve).</p>` : `<form id="payf" class="q-win"><div class="row2"><label class="f"><span>Monto</span><input name="amount" inputmode="decimal" required></label><label class="f"><span>Fecha</span><input type="date" name="paid_on" value="${today()}"></label></div>
            <div class="row2"><label class="f"><span>Concepto</span><input name="concept" maxlength="80" list="qcp" value="${pays.length ? "Saldo" : "Seña"}"></label><label class="f"><span>Medio</span><input name="method" maxlength="40" list="qmt" placeholder="Transferencia"></label></div>
            <datalist id="qcp"><option value="Seña"><option value="Cuota"><option value="Saldo"></datalist><datalist id="qmt"><option value="Transferencia"><option value="Efectivo"><option value="Tarjeta"></datalist>
            <button class="btn sm" type="submit">Registrar cobro</button></form>`}` : ""}
        ${ty === "boda" ? (q.wedding_id ? `<p style="margin-top:14px"><a class="btn ghost sm" href="#boda/${q.wedding_id}">Ver la ficha de la boda →</a></p>`
          : q.status === "accepted" ? `<p style="margin-top:14px"><button class="btn" type="button" id="qconv">Crear la ficha de la boda</button></p><p class="muted">Se completa con los datos del presupuesto; después das acceso a Novios de Ceci como siempre.</p>` : "") : ""}
        ${q.status === "draft" ? `<p class="msg" style="margin-top:14px">Es un borrador: el cliente todavía no puede abrir el link. Se activa al enviarlo por WhatsApp o al copiar el mensaje.</p>` : ""}`
      : `<p class="muted">Guardá el presupuesto para generar el link privado, el PDF y el mensaje de WhatsApp.</p>`}
    </section></div>`);

  const form = $("#qf");
  const again = () => viewQuote(q.id, shell, flash, { onConvert });
  $$("[data-ty]", form).forEach((b) => (b.onclick = async () => {
    if (b.dataset.ty === ty) return;
    if (!saved) { sessionStorage.setItem("q_new_type", b.dataset.ty); return viewQuote("nuevo", shell, flash, { onConvert }); }
    const items = [...packagesAsOptions(await contentFor(b.dataset.ty)), ...Q.totals(q).items];
    const { error } = await sb.from("pwe_quotes").update({ event_type: b.dataset.ty, items }).eq("id", q.id);
    if (error) return flash(errText(error), "err"); flash("Cambiaste el tipo de evento: revisá las experiencias y los textos."); again();
  }));
  const rows = () => $$(".q-item", form).map((r) => ({ kind: "item", label: $(".ql", r).value.trim(), detail: $(".qd", r).value.trim(), amount: money($(".qa", r).value) }));
  const optRows = () => readPkgs($("#opts"), { withShow: true }).list;
  const drawItems = (items) => {
    $("#items").innerHTML = items.map((i, n) => `<div class="q-item"><div class="row2"><label class="f"><span>Concepto</span><input class="ql" list="qsv" maxlength="80" value="${esc(i.label)}"></label>
      <label class="f"><span>Monto</span><input class="qa" inputmode="decimal" value="${typeof i.amount === "number" ? fmtIn(i.amount, form.currency.value) : esc(i.amount || "")}" placeholder="0"></label></div>
      <label class="f"><span>Detalle (opcional)</span><input class="qd" maxlength="300" value="${esc(i.detail)}" placeholder="Qué incluye"></label>
      <button type="button" class="link q-del" data-del="${n}">Quitar</button></div>`).join("") + `<datalist id="qsv">${Q.SERVICE_PRESETS.map((s) => `<option value="${esc(s)}">`).join("")}</datalist>`;
    $$("[data-del]", form).forEach((b) => (b.onclick = () => { const it = rows(); it.splice(+b.dataset.del, 1); drawItems(it); sum(); }));
  };
  const read = () => {
    const fd = new FormData(form), items = [...optRows(), ...rows().filter((i) => i.label)];
    return { event_type: ty, partner1: fd.get("partner1").trim(), partner2: fd.get("partner2").trim(), client_phone: fd.get("client_phone").trim() || null, client_email: fd.get("client_email").trim() || null,
      event_date: fd.get("event_date") || null, city: fd.get("city").trim() || null, venue: fd.get("venue").trim() || null,
      violinist: fd.get("violinist") === "equipo" ? "equipo" : "ceci", violinist_name: fd.get("violinist") === "equipo" ? fd.get("violinist_name").trim() || null : null,
      source: fd.get("source").trim() || null, items, discount: money(fd.get("discount")), currency: fd.get("currency"),
      deposit_pct: Math.max(0, Math.min(100, parseInt(fd.get("deposit_pct") || "0", 10) || 0)), valid_until: fd.get("valid_until") || null,
      intro: fd.get("intro").trim() || null, notes: fd.get("notes").trim() || null, observations: fd.get("observations").trim() || null, next_action_on: fd.get("next_action_on") || null, next_action: fd.get("next_action").trim() || null, pdf_style: ["deck", "beige"].includes(fd.get("pdf_style")) ? fd.get("pdf_style") : "v3" };
  };
  const bad = (d) => d.items.some((i) => Number.isNaN(i.amount)) || Number.isNaN(d.discount);
  bindPkgs($("#opts"), () => sum());
  $("#addpk").onclick = () => { $("#opts").insertAdjacentHTML("beforeend", pkgCard({ ...newCustom(), _on: true }, { cur, instruments: instVocab, withShow: true })); $("#opts .pk:last-child .pk-scope").focus(); sum(); };
  const sum = () => {
    const d = read(); if (bad(d)) return ($("#sum").innerHTML = `<span class="err">Revisá los montos: usá solo números.</span>`);
    const t = Q.totals(d), o = d.items.filter((i) => i.kind === "option");
    $("#sum").innerHTML = [o.length ? `${o.length} ${o.length === 1 ? "experiencia" : "experiencias"} para elegir` : "", t.total ? `Propuesta cerrada <b>${Q.fmtMoney(t.total, d.currency)}</b>${d.deposit_pct ? ` · seña ${Q.fmtMoney(t.deposit, d.currency)}` : ""}` : ""].filter(Boolean).join(" · ") || "Marcá al menos una experiencia o agregá un concepto.";
  };
  drawItems(Q.totals(q).items.length ? Q.totals(q).items.map((i) => ({ ...i })) : hasPk ? [] : [{ label: "", detail: "", amount: "" }]);
  $("#add").onclick = () => { drawItems([...rows(), { label: "", detail: "", amount: "" }]); sum(); $$(".ql", form).pop().focus(); };
  form.addEventListener("input", sum); form.addEventListener("change", sum); sum();

  form.onsubmit = async (e) => {
    e.preventDefault(); const d = read(), msg = (t) => ($("#qm").innerHTML = `<p class="msg err">${esc(t)}</p>`);
    if (!d.partner1) return msg(`Escribí ${ty === "boda" ? "al menos el nombre de un integrante" : ty === "xv" ? "el nombre de la quinceañera" : "el nombre del cliente"}.`);
    if (!d.items.length) return msg("Marcá al menos una experiencia o agregá un concepto con su monto.");
    if (bad(d)) return msg("Revisá los montos: usá solo números.");
    const b = e.submitter; b.disabled = true;
    const r = saved ? await sb.from("pwe_quotes").update({ ...d, updated_at: new Date().toISOString() }).eq("id", q.id).select().single()
                    : await sb.from("pwe_quotes").insert(d).select().single();
    b.disabled = false;
    if (r.error) return msg(errText(r.error));
    if (saved) { await again(); flash("Cambios guardados. El link ya muestra la versión nueva."); }
    else { location.hash = "#presupuesto/" + r.data.id; setTimeout(() => flash("Presupuesto guardado. Ya podés enviarlo."), 200); }
  };
  if (!saved) return;

  const markSent = async () => { if (q.status === "draft") { await sb.from("pwe_quotes").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", q.id); q.status = "sent"; } };
  const wa = Q.whatsappToCouple(q, q.client_phone);
  if (wa.url) $("#qwa").href = wa.url; else { $("#qwa").removeAttribute("href"); $("#qwa").setAttribute("aria-disabled", "true"); $("#qwanote").textContent = "Cargá el WhatsApp del cliente y guardá para enviarlo directo. Mientras, podés copiar el mensaje."; }
  $("#qwa").onclick = (e) => { if (!wa.url) return e.preventDefault(); markSent().then(() => setTimeout(again, 800)); };
  $("#qcopy").onclick = async (e) => {
    const btn = e.currentTarget; try { await navigator.clipboard.writeText(wa.text); btn.textContent = "Mensaje y link copiados"; } catch { btn.textContent = "No se pudo copiar"; }
    await markSent(); setTimeout(() => (btn.textContent = "Copiar mensaje con link"), 2500);
  };
  const dl = (style) => async (e) => {
    const btn = e.currentTarget, old = btn.textContent; btn.disabled = true; btn.textContent = "Preparando…";
    try { const qq = { ...q, pdf_style: style }; const blob = await Q.pdfFor(qq, { url: link, content }); const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = Q.pdfName(qq); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
    catch (err) { flash(errText(err), "err"); } finally { btn.disabled = false; btn.textContent = old; }
  };
  $("#qpdf").onclick = dl(Q.styleOf(q)); $$("[data-pdfst]").forEach((b) => (b.onclick = dl(b.dataset.pdfst)));
  const win = $("#winf");
  if (win) {
    win.pick.onchange = () => ($("#winamt").hidden = win.pick.value !== "otro");
    win.onsubmit = async (e) => {
      e.preventDefault(); const v = win.pick.value; let amount, label;
      if (v === "total") { amount = Q.totals(q).total; label = "Propuesta cerrada"; }
      else if (v === "otro") { amount = money(win.amount.value); label = "Monto acordado"; if (!amount || Number.isNaN(amount)) return flash("Escribí el monto vendido.", "err"); }
      else { const o = opts[+v.slice(1)]; amount = o.amount; label = Q.optionLabel(o); }
      const { error } = await sb.from("pwe_quotes").update({ status: "accepted", accepted_amount: amount, accepted_label: label, decided_at: new Date().toISOString(), next_action_on: null, next_action: null, sent_at: q.sent_at || new Date().toISOString() }).eq("id", q.id);
      if (error) return flash(errText(error), "err"); flash("¡Vendido! Registrá la seña en “Cobros”."); again();
    };
  }
  const lostf = $("#lostf");
  if (lostf) lostf.onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.from("pwe_quotes").update({ status: "declined", lost_reason: lostf.reason.value.trim() || null, decided_at: new Date().toISOString(), next_action_on: null, sent_at: q.sent_at || new Date().toISOString() }).eq("id", q.id);
    if (error) return flash(errText(error), "err"); again();
  };
  if ($("#reopen")) $("#reopen").onclick = async () => {
    const { error } = await sb.from("pwe_quotes").update({ status: "sent", decided_at: null, accepted_amount: null, accepted_label: null, lost_reason: null }).eq("id", q.id);
    if (error) return flash(errText(error), "err"); again();
  };
  const payf = $("#payf");
  if (payf) payf.onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(payf), amount = money(fd.get("amount"));
    if (!amount || Number.isNaN(amount)) return flash("Escribí un monto mayor a cero.", "err");
    const { error } = await sb.from("pwe_quote_payments").insert({ quote_id: q.id, amount, paid_on: fd.get("paid_on"), concept: fd.get("concept").trim() || "Pago", method: fd.get("method").trim() || null });
    if (error) return flash(errText(error), "err"); flash("Cobro registrado."); again();
  };
  $$("[data-delpay]").forEach((b) => (b.onclick = async () => {
    if (b.dataset.ok !== "1") { b.dataset.ok = "1"; b.textContent = "¿Seguro?"; return; }
    const { error } = await sb.from("pwe_quote_payments").delete().eq("id", b.dataset.delpay);
    if (error) return flash(errText(error), "err"); again();
  }));
  if ($("#qconv")) $("#qconv").onclick = () => onConvert?.({ ...q, _sold: sold });
}
