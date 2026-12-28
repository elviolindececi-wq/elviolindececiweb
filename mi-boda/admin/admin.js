// Panel de administración de Ceci
import { sb, $, $$, esc, QUESTIONS, PACKAGES, STATUS, SERVICES, BENEFITS, fmtDate, fmtShort, daysUntil, zonedToIso, isoToZoned, errText, signedUrl, renderLogin, calendarLinks } from "../pwe-core.js?v=11";
import { renderSoundtrack } from "../soundtrack.js?v=17";
import { renderWelcomeTab, autoPrepare } from "./welcome-admin.js?v=14";
import { viewQuotes, viewQuote, viewCrm } from "./quotes-admin.js?v=12";
import { viewContent } from "./content-admin.js?v=6";
import { viewLibrary } from "./library-admin.js?v=6";
import { renderContractTab } from "./contract-admin.js?v=7";

const app = $("#app");
const PORTAL_URL = new URL("../", location.href).href; // .../mi-boda/
const st = { user: null, weddings: [], filter: { status: "", package: "" }, w: null, tab: "datos" };

boot().catch((e) => fatal(errText(e)));
window.addEventListener("hashchange", () => st.user && route());

async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return renderLogin(app, { title: "Panel de Ceci", lead: "Acceso exclusivo para Ceci y su equipo.", redirect: location.origin + location.pathname });
  st.user = session.user;
  const { data: isAdmin, error } = await sb.rpc("pwe_is_admin");
  if (error) return fatal(errText(error));
  if (!isAdmin) {
    app.innerHTML = `<p class="loading">La cuenta ${esc(st.user.email)} no tiene permisos de administración.<br><br><button class="btn" id="out">Cerrar sesión</button></p>`;
    $("#out").onclick = () => sb.auth.signOut().then(() => location.reload());
    return;
  }
  route();
}

function shell(html) {
  app.innerHTML = `<div class="shell">
    <aside class="side"><a class="brand" href="#">El Violín de Ceci</a><div class="status">Panel · Private Wedding Experience</div>
      <nav><a href="#" class="${location.hash.startsWith("#boda") || location.hash.startsWith("#presupuesto") || location.hash === "#crm" || location.hash === "#contenido" || location.hash === "#catalogo" ? "" : "on"}">Bodas</a><a href="#nueva">Nueva pareja</a><a href="#presupuestos" class="${location.hash.startsWith("#presupuesto") ? "on" : ""}">Presupuestos</a><a href="#contenido" class="${location.hash === "#contenido" ? "on" : ""}">Contenido de propuestas</a><a href="#catalogo" class="${location.hash === "#catalogo" ? "on" : ""}">Catálogo de temas</a><a href="#crm" class="${location.hash === "#crm" ? "on" : ""}">Tablero</a><a href="${PORTAL_URL}" target="_blank" rel="noopener">Ver Novias de Ceci ↗</a></nav>
      <div class="foot"><div>${esc(st.user.email)}</div><button class="link" id="out">Cerrar sesión</button></div></aside>
    <main class="main" id="main"><div class="topbar"><button class="link" id="out2">Cerrar sesión</button></div>${html}</main></div>`;
  for (const id of ["out", "out2"]) { const b = $("#" + id); if (b) b.onclick = () => sb.auth.signOut().then(() => location.reload()); }
}

async function route() {
  const h = location.hash;
  if (h.startsWith("#boda/")) return viewWedding(h.split("/")[1]);
  if (h === "#presupuestos") return viewQuotes(shell, flash);
  if (h === "#crm") return viewCrm(shell, flash);
  if (h === "#contenido") return viewContent(shell, flash);
  if (h === "#catalogo") return viewLibrary(shell, flash);
  if (h.startsWith("#presupuesto/")) return viewQuote(h.split("/")[1], shell, flash, { onConvert: convertQuote });
  await viewList();
  if (h === "#nueva") openWeddingForm();
}

function flash(text, cls = "ok") {
  const m = $("#main"); if (!m) return;
  const p = document.createElement("p"); p.className = "msg " + cls; p.setAttribute("role", cls === "err" ? "alert" : "status"); p.textContent = text;
  m.prepend(p); setTimeout(() => p.remove(), 6000);
}

// ---------- Listado
async function viewList() {
  shell(`<p class="loading">Cargando bodas…</p>`);
  const [w, t, s] = await Promise.all([
    sb.from("pwe_weddings").select("*").order("wedding_at"),
    sb.from("pwe_tasks").select("wedding_id,title,status,applicable,due_at,sort").order("sort"),
    sb.from("pwe_questionnaire_status").select("*"),
  ]);
  if (w.error || t.error || s.error) return flash(errText(w.error || t.error || s.error), "err");
  const pays = await sb.from("pwe_payments").select("wedding_id,amount");
  const paid = (id) => (pays.data || []).filter((x) => x.wedding_id === id).reduce((a, x) => a + Number(x.amount), 0);
  st.weddings = w.data;
  const f = st.filter;
  const rows = w.data.filter((x) => (!f.status || x.status === f.status) && (!f.package || x.package_name === f.package));
  const nextStep = (id) => {
    const p = t.data.find((k) => k.wedding_id === id && k.applicable && k.status !== "done");
    return p ? p.title : "—";
  };
  const prog = (id) => { const a = t.data.filter((k) => k.wedding_id === id && k.applicable); return a.length ? Math.round(a.filter((k) => k.status === "done").length / a.length * 100) + "%" : "—"; };
  $("#main").innerHTML = `<div class="topbar"></div>
    <div class="head"><div><p class="eyebrow">Panel de Ceci</p><h1>Bodas</h1></div><button class="btn" id="new">Nueva pareja</button></div>
    <div class="filters">
      <label class="sr" for="fs">Estado</label><select id="fs"><option value="">Todos los estados</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${f.status === k ? "selected" : ""}>${v}</option>`).join("")}</select>
      <label class="sr" for="fp">Paquete</label><select id="fp"><option value="">Todos los paquetes</option>${[...new Set(w.data.map((x) => x.package_name).filter(Boolean))].sort().map((n) => `<option value="${esc(n)}" ${f.package === n ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
    </div>
    <div class="card" style="padding:8px 16px;overflow-x:auto">
    ${rows.length ? `<table class="table"><thead><tr><th>Pareja</th><th>Paquete</th><th>Fecha</th><th>Estado</th><th>Avance</th><th>Próximo paso</th><th><span class="sr">Borrar</span></th></tr></thead><tbody>
      ${rows.map((x) => `<tr class="click" data-id="${x.id}" tabindex="0"><td><b>${esc(x.partner1)} &amp; ${esc(x.partner2)}</b><br><span class="muted">${s.data.find((q) => q.wedding_id === x.id)?.submitted_at ? "Cuestionario enviado" : ""}</span></td>
        <td>${x.violinist === "equipo" ? `<span class="chip">Orpheo · ${esc(x.violinist_name || "a asignar")}</span>` : `<span class="chip ok">✦ Ceci</span>`}<br>${esc(x.package_name || PACKAGES[x.package])}${x.total_fee != null ? `<br><span class="muted">Saldo ${fmtMoney(Math.max(x.total_fee - paid(x.id), 0), x.currency)}</span>` : ""}</td><td>${fmtShort(x.wedding_at, x.time_zone)}<br><span class="muted">${daysUntil(x.wedding_at, x.time_zone)} días</span></td>
        <td><span class="st ${x.status}">${esc(STATUS[x.status])}</span></td><td>${prog(x.id)}</td><td>${esc(nextStep(x.id))}</td><td class="row-del"><button class="del-w" data-del="${x.id}" aria-label="Borrar la boda de ${esc(x.partner1)} y ${esc(x.partner2)}" title="Borrar boda"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></td></tr>`).join("")}
    </tbody></table>` : `<p class="muted" style="padding:20px 4px">${w.data.length ? "Ninguna boda coincide con el filtro." : "Todavía no hay bodas. Creá la primera con “Nueva pareja”."}</p>`}</div>`;
  $("#new").onclick = () => openWeddingForm();
  $("#fs").onchange = (e) => { f.status = e.target.value; viewList(); };
  $("#fp").onchange = (e) => { f.package = e.target.value; viewList(); };
  $$("[data-del]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); askDeleteWedding(w.data.find((x) => x.id === b.dataset.del)); }));
  $$("tr[data-id]").forEach((r) => { r.onclick = () => (location.hash = "#boda/" + r.dataset.id); r.addEventListener("keydown", (e) => { if (e.key === "Enter") r.click(); }); });
}

// ---------- Borrar una boda: aviso claro + casilla + segundo toque. Sin diálogos del navegador.
function askDeleteWedding(w) {
  if (!w) return;
  document.querySelector(".del-modal")?.remove();
  const name = `${w.partner1} & ${w.partner2}`;
  const m = document.createElement("div");
  m.className = "del-modal";
  m.innerHTML = `<div class="del-box" role="dialog" aria-modal="true" aria-labelledby="del-t">
    <p class="eyebrow" style="color:#9A3B2E">Acción definitiva</p>
    <h2 id="del-t">¿Borrar la boda de ${esc(name)}?</h2>
    <p class="del-date">${fmtShort(w.wedding_at, w.time_zone)}</p>
    <div class="del-warn"><b>Se borra todo y no se puede recuperar:</b>
      <ul><li>Ficha, fecha, montos y pagos registrados</li><li>Contrato, firmas y notas</li><li>Su música: canciones, momentos y comentarios</li><li>Su historia, carta, tareas y cuestionario</li><li>Fotos de portada y archivos subidos</li><li>El acceso de la pareja a su espacio en Novias de Ceci</li></ul>
      <span class="muted">Los presupuestos vinculados se conservan, sin boda asociada.</span></div>
    <label class="del-ok"><input type="checkbox" id="del-chk"> Entiendo que se borra todo y no se puede recuperar.</label>
    <div class="del-act"><button class="btn ghost" id="del-no">Cancelar</button><button class="btn del-yes" id="del-yes" disabled>Borrar boda</button></div>
    <p class="msg err" id="del-err" hidden></p></div>`;
  document.body.appendChild(m);
  const yes = m.querySelector("#del-yes"), chk = m.querySelector("#del-chk");
  const close = () => { m.remove(); document.removeEventListener("keydown", esc_); };
  const esc_ = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc_);
  m.addEventListener("click", (e) => { if (e.target === m) close(); });
  m.querySelector("#del-no").onclick = close;
  m.querySelector("#del-no").focus();
  chk.onchange = () => { yes.disabled = !chk.checked; delete yes.dataset.armed; yes.textContent = "Borrar boda"; };
  yes.onclick = async () => {
    if (!yes.dataset.armed) { yes.dataset.armed = 1; yes.textContent = "¿Seguro? Tocá de nuevo para borrar"; return; }
    yes.disabled = true; yes.textContent = "Borrando…";
    try {
      // Archivos privados de la boda (carpeta {id}/ y sus subcarpetas).
      const bucket = sb.storage.from("pwe-private"), paths = [];
      const walk = async (dir, depth) => {
        const { data } = await bucket.list(dir, { limit: 1000 });
        for (const o of Array.isArray(data) ? data : []) { const pth = `${dir}/${o.name}`; if (o.id) paths.push(pth); else if (depth < 3) await walk(pth, depth + 1); }
      };
      try { await walk(w.id, 0); if (paths.length) await bucket.remove(paths); } catch (_) { /* los archivos no frenan el borrado */ }
      const { error } = await sb.from("pwe_weddings").delete().eq("id", w.id);
      if (error) throw error;
      close(); await viewList(); flash(`Se borró la boda de ${name}.`);
    } catch (e) {
      const er = m.querySelector("#del-err"); er.hidden = false; er.textContent = errText(e);
      yes.disabled = false; delete yes.dataset.armed; yes.textContent = "Borrar boda";
    }
  };
}

// ---------- Formulario de boda (alta y edición)
function weddingFields(w = {}) {
  const tz = w.time_zone || "America/Asuncion";
  const z = w.wedding_at ? isoToZoned(w.wedding_at, tz) : { date: "", time: "18:00" };
  const zones = ["America/Asuncion", "America/Argentina/Buenos_Aires", "America/Sao_Paulo", "America/Montevideo", "America/Santiago", "America/Lima", "America/Bogota", "America/Mexico_City", "America/New_York", "Europe/Madrid"];
  if (!zones.includes(tz)) zones.unshift(tz);
  return `<div class="row2"><label class="f"><span>Integrante 1</span><input type="text" name="partner1" required maxlength="80" value="${esc(w.partner1)}"></label>
    <label class="f"><span>Integrante 2</span><input type="text" name="partner2" required maxlength="80" value="${esc(w.partner2)}"></label></div>
    <div class="row2"><label class="f"><span>Fecha de la boda</span><input type="date" name="date" required value="${z.date}"></label>
    <label class="f"><span>Hora de inicio</span><input type="time" name="time" required value="${z.time}"></label></div>
    <div class="row2"><label class="f"><span>Zona horaria del evento</span><select name="time_zone">${zones.map((x) => `<option ${x === tz ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    <label class="f"><span>Estado de la reserva</span><select name="status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${(w.status || "pending") === k ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>
    <div class="row2"><label class="f"><span>Lugar</span><input type="text" name="venue" maxlength="160" value="${esc(w.venue)}"></label>
    <label class="f"><span>Ciudad</span><input type="text" name="city" maxlength="80" value="${esc(w.city)}"></label></div>
    <div class="row2"><label class="f"><span>Contrato firmado el</span><input type="date" name="contract_signed_on" value="${w.contract_signed_on || ""}"></label>
    <label class="f"><span>Número de novia de la temporada (vacío = automático)</span><input type="number" name="vip_number" min="1" max="999" value="${w.vip_number ?? ""}" placeholder="Automático"></label></div>
    <label class="f"><span>Nota de Ceci en su espacio (vacía = una nota automática según cómo vienen)</span><textarea name="ceci_note" rows="2" maxlength="1000" style="min-height:60px" placeholder="Ej.: Paz, Diego: ya leí su historia. El 12 de enero les presento su repertorio.">${esc(w.ceci_note || "")}</textarea></label>
    <label class="f"><span>WhatsApp de la pareja (para enviar la bienvenida)</span><input type="text" name="couple_phone" maxlength="40" inputmode="tel" placeholder="+595 981 123 456" value="${esc(w.couple_phone)}"></label>
    <div class="row2"><label class="f"><span>Instagram de ${w.partner1 ? esc(w.partner1) : "integrante 1"}</span><input type="text" name="instagram1" maxlength="40" placeholder="@usuario" value="${esc(w.instagram1)}"></label>
    <label class="f"><span>Instagram de ${w.partner2 ? esc(w.partner2) : "integrante 2"}</span><input type="text" name="instagram2" maxlength="40" placeholder="@usuario" value="${esc(w.instagram2)}"></label></div>
    <label class="f check-line"><input type="checkbox" name="social_ok" ${w.social_ok ? "checked" : ""}> La pareja autoriza que Ceci comparta fotos de su boda en redes</label>
    <div class="row2"><label class="f"><span>¿Quién toca?</span><select name="violinist">
      <option value="ceci" ${w.violinist !== "equipo" ? "selected" : ""}>Ceci · experiencia Novios de Ceci</option>
      <option value="equipo" ${w.violinist === "equipo" ? "selected" : ""}>Violinista de Orpheo</option></select></label>
    <label class="f"><span>Nombre de la violinista de Orpheo</span><input type="text" name="violinist_name" maxlength="60" placeholder="Ej.: Ana" value="${esc(w.violinist_name)}"></label></div>
    <p class="muted" style="margin:-4px 0 14px">La experiencia Novios de Ceci es exclusiva de las bodas con ella. Si toca una violinista de Orpheo, la pareja tiene el mismo espacio para armar su repertorio, y las piezas y mensajes van firmados por ella como Orpheo (una marca de El Violín de Ceci), sin el sello de Ceci.</p>
    <label class="f"><span>Paquete (lo ve la pareja)</span><input type="text" name="package_name" required maxlength="80" list="pkg-list" placeholder="Ej.: Signature · Ceremonia y cóctel" value="${esc(w.package_name)}">
      <datalist id="pkg-list">${[...new Set(st.weddings.map((x) => x.package_name).filter(Boolean))].map((n) => `<option value="${esc(n)}">`).join("")}</datalist></label>
    <fieldset class="f fees" style="border:0;padding:0;margin:0 0 6px"><legend class="muted" style="margin-bottom:6px">Honorarios (los ve la pareja)</legend>
      <div class="row3"><label class="f"><span>Moneda</span><select name="currency">${["PYG", "USD", "BRL", "ARS", "EUR"].map((c) => `<option ${(w.currency || "PYG") === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      <label class="f"><span>Total</span><input type="text" inputmode="decimal" name="total_fee" value="${w.total_fee ?? ""}" placeholder="0"></label>
      <label class="f"><span>Fecha límite del saldo</span><input type="date" name="balance_due_on" value="${w.balance_due_on || ""}"></label></div>
      <p class="muted saldo-line">${w.id ? `Pagado: <b data-paid>${fmtMoney(w.paid || 0, w.currency || "PYG")}</b> · Saldo pendiente: <b data-saldo>—</b> · <button type="button" class="link" data-go-pagos>Cargar pagos</button>` : `Los pagos (seña, cuotas) se cargan después en la pestaña “Pagos”. Saldo: <b data-saldo>—</b>`}</p></fieldset>
    <fieldset class="f" style="border:0;padding:0;margin:0 0 14px"><legend class="muted" style="margin-bottom:6px">Servicios contratados</legend><div class="checks">
      ${Object.entries(SERVICES).map(([k, v]) => `<label><input type="checkbox" name="services" value="${k}" ${(w.services || []).includes(k) ? "checked" : ""}> ${v}</label>`).join("")}</div></fieldset>
    <fieldset class="f" style="border:0;padding:0;margin:0 0 14px"><legend class="muted" style="margin-bottom:6px">Beneficios habilitados (solo si están en el contrato)</legend><div class="checks">
      ${Object.entries(BENEFITS).map(([k, v]) => `<label><input type="checkbox" name="benefits" value="${k}" ${(w.benefits || []).includes(k) ? "checked" : ""}> ${v}</label>`).join("")}</div></fieldset>
    <fieldset class="f" style="border:0;padding:0;margin:0 0 6px"><legend class="muted" style="margin-bottom:6px">Wedding planner</legend>
      <div class="row3 planner"><label class="f"><span>Nombre</span><input type="text" name="planner_name" maxlength="120" value="${esc(w.planner_name)}"></label>
      <label class="f"><span>WhatsApp</span><input type="text" name="planner_phone" maxlength="40" inputmode="tel" placeholder="+595…" value="${esc(w.planner_phone)}"></label>
      <label class="f"><span>Correo</span><input type="email" name="planner_email" maxlength="160" value="${esc(w.planner_email)}"></label></div></fieldset>
    <label class="f"><span>Notas internas (no las ve la pareja)</span><textarea name="admin_notes" rows="3" maxlength="4000" style="min-height:80px">${esc(w.admin_notes)}</textarea></label>`;
}
function readWedding(form) {
  const fd = new FormData(form), tz = fd.get("time_zone");
  return {
    partner1: fd.get("partner1").trim(), partner2: fd.get("partner2").trim(),
    wedding_at: zonedToIso(fd.get("date"), fd.get("time"), tz), time_zone: tz, status: fd.get("status"),
    venue: fd.get("venue").trim() || null, city: fd.get("city").trim() || null, couple_phone: fd.get("couple_phone").trim() || null, violinist: fd.get("violinist") === "equipo" ? "equipo" : "ceci", violinist_name: fd.get("violinist") === "equipo" ? (fd.get("violinist_name").trim() || null) : null, instagram1: ((v) => { v = String(v || "").trim().replace(/^@+/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?].*$/, ""); return v ? "@" + v : null; })(fd.get("instagram1")), instagram2: ((v) => { v = String(v || "").trim().replace(/^@+/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?].*$/, ""); return v ? "@" + v : null; })(fd.get("instagram2")), social_ok: fd.get("social_ok") === "on",
    planner_name: fd.get("planner_name").trim() || null, planner_phone: fd.get("planner_phone").trim() || null, planner_email: fd.get("planner_email").trim().toLowerCase() || null,
    services: fd.getAll("services"), benefits: fd.getAll("benefits"),
    package_name: fd.get("package_name").trim() || null, currency: fd.get("currency"),
    total_fee: money(fd.get("total_fee")), balance_due_on: fd.get("balance_due_on") || null,
    contract_signed_on: fd.get("contract_signed_on") || null, ceci_note: (fd.get("ceci_note") || "").trim() || null,
    vip_number: fd.get("vip_number") ? Math.max(1, Math.min(999, parseInt(fd.get("vip_number"), 10) || 0)) || null : null,
  };
}
// "5.000.000" o "1500,50" → número; vacío → null
function money(v) {
  v = String(v || "").trim(); if (!v) return null;
  v = v.replace(/\s/g, "");
  if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, "").replace(",", "."); else v = v.replace(/[.,](?=\d{3}(\D|$))/g, "");
  const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : NaN;
}
export function fmtMoney(n, cur) {
  if (n === null || n === undefined || n === "") return "—";
  return new Intl.NumberFormat("es-PY", { style: "currency", currency: cur || "PYG", maximumFractionDigits: cur === "PYG" ? 0 : 2 }).format(n);
}
function bindFees(form) {
  const upd = () => {
    const t = money(form.total_fee.value), d = Number(form.dataset.paid || 0), cur = form.currency.value;
    form.querySelector("[data-saldo]").textContent = t === null || Number.isNaN(t) || Number.isNaN(d) ? "—" : fmtMoney(Math.max(t - d, 0), cur);
  };
  ["total_fee", "currency"].forEach((k) => form[k].addEventListener("input", upd)); upd();
  const go = form.querySelector("[data-go-pagos]"); if (go) go.onclick = () => { st.tab = "pagos"; viewWedding(st.w.id); };
}
function feesInvalid(data) { if (data.planner_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.planner_email)) return "Revisá el correo de la wedding planner."; return Number.isNaN(data.total_fee) ? "Revisá el total: usá solo números." : ""; }
async function saveNotes(wid, form) {
  const v = form.admin_notes.value.trim() || null;
  return sb.from("pwe_wedding_private").upsert({ wedding_id: wid, admin_notes: v, updated_at: new Date().toISOString() });
}

// Presupuesto aceptado → ficha de la boda con sus datos.
function convertQuote(q) {
  const t = Number(q._sold) || 0;
  openWeddingForm({ partner1: q.partner1, partner2: q.partner2, wedding_at: q.event_date ? zonedToIso(q.event_date, "18:00", "America/Asuncion") : null,
    venue: q.venue, city: q.city, couple_phone: q.client_phone, violinist: q.violinist, violinist_name: q.violinist_name,
    package_name: q.package_name || "Personalizado", total_fee: Math.max(t, 0), currency: q.currency, status: "confirmed" },
    async (w) => { await sb.from("pwe_quotes").update({ wedding_id: w.id }).eq("id", q.id); });
}
function openWeddingForm(pre = {}, after = null) {
  const ov = document.createElement("div"); ov.className = "overlay";
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">Nueva pareja</h2>
    <form id="wf">${weddingFields(pre)}<div id="wm"></div><p style="display:flex;gap:10px;justify-content:flex-end;margin:6px 0 0">
    <button type="button" class="btn ghost" id="cancel">Cancelar</button><button class="btn" type="submit">Crear boda</button></p></form></div>`;
  document.body.append(ov);
  const close = () => { ov.remove(); if (location.hash === "#nueva") history.replaceState(null, "", "#"); };
  $("#cancel", ov).onclick = close;
  ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
  $("input", ov).focus(); bindFees($("#wf", ov));
  $("#wf", ov).onsubmit = async (e) => {
    e.preventDefault();
    const b = e.submitter; b.disabled = true;
    const data = { ...readWedding(e.target), created_by: st.user.id };
    const bad = feesInvalid(data); if (bad) { $("#wm", ov).innerHTML = `<p class="msg err">${esc(bad)}</p>`; b.disabled = false; return; }
    const { data: w, error } = await sb.from("pwe_weddings").insert(data).select().single();
    if (error) { $("#wm", ov).innerHTML = `<p class="msg err">${esc(errText(error))}</p>`; b.disabled = false; return; }
    await saveNotes(w.id, e.target);
    if (after) await after(w);
    const g = await sb.rpc("pwe_generate_tasks", { wid: w.id });
    await sb.rpc("pwe_generate_moments", { wid: w.id });
    close();
    location.hash = "#boda/" + w.id;
    setTimeout(() => flash(g.error ? "Boda creada, pero no se pudieron crear las tareas: " + errText(g.error) : `Boda creada con ${g.data} tareas del journey. Preparando la tarjeta de bienvenida y las otras piezas…`, g.error ? "err" : "ok"), 300);
    autoPrepare(w, []).then((d) => d.length && flash(`Listas para enviar: ${d.join(", ")} (pestaña “Tarjetas y cartas”).`)).catch((err) => flash("No se pudieron preparar las tarjetas: " + errText(err) + ". Podés generarlas en “Tarjetas y cartas”.", "err"));
  };
}

// ---------- Ficha de boda
async function viewWedding(id) {
  shell(`<p class="loading">Cargando…</p>`);
  const { data: w, error } = await sb.from("pwe_weddings").select("*").eq("id", id).maybeSingle();
  if (location.hash !== "#boda/" + id) return; // se navegó a otra sección mientras cargaba
  if (error || !w) return flash(error ? errText(error) : "No se encontró la boda.", "err");
  st.w = w;
  const tabs = [["datos", "Datos y portada"], ["acceso", "Invitaciones y acceso"], ["banda", "Banda sonora"], ["tareas", "Journey y tareas"], ["historia", "Cuestionario"], ["pagos", "Pagos"], ["contrato", "Contrato"], ["carta", "Carta de bienvenida"], ["tarjeta", "Tarjetas y cartas"]];
  $("#main").innerHTML = `<div class="topbar"></div><p><a href="#">← Todas las bodas</a></p>
    <div class="head"><div><p class="eyebrow">${esc(w.package_name || PACKAGES[w.package])} · ${fmtDate(w.wedding_at, w.time_zone)}</p><h1>${esc(w.partner1)} &amp; ${esc(w.partner2)}</h1></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:10px"><span class="st ${w.status}">${esc(STATUS[w.status])}</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><a class="btn sm ghost" id="as-couple" target="_blank" rel="noopener">Ver como la pareja ↗</a><a class="btn sm" id="cal-g" target="_blank" rel="noopener">Agendar en Google Calendar</a><a class="btn sm ghost" id="cal-i">Descargar .ics</a></div></div></div>
    <div class="tabs" role="tablist">${tabs.map(([k, v]) => `<button role="tab" data-tab="${k}" class="${st.tab === k ? "on" : ""}" aria-selected="${st.tab === k}">${v}</button>`).join("")}</div>
    <div id="tab"></div>`;
  { const L = calendarLinks(w, { details: [w.package_name || PACKAGES[w.package], w.violinist === "equipo" ? `Orpheo · ${w.violinist_name || "equipo"}` : "Toca Ceci", w.planner_name ? `Planner: ${w.planner_name} ${w.planner_phone || ""}` : "", `Panel: ${location.origin}${location.pathname}#boda/${w.id}`].filter(Boolean).join("\n") });
    $("#as-couple").href = PORTAL_URL + "?ver=" + encodeURIComponent(w.id); $("#cal-g").href = L.google; $("#cal-i").href = L.icsUrl; $("#cal-i").download = L.file; }
  $$("[data-tab]").forEach((b) => (b.onclick = () => { st.tab = b.dataset.tab; $$("[data-tab]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); }); renderTab(); }));
  renderTab();
}
function renderTab() { ({ datos: tabData, acceso: tabAccess, banda: tabSoundtrack, tareas: tabTasks, historia: tabQuestionnaire, carta: tabLetter, tarjeta: tabCard, pagos: tabPayments, contrato: () => renderContractTab($("#tab"), st.w) }[st.tab])(); }
async function tabPayments() {
  const w = st.w, el = $("#tab");
  const { data: ps, error } = await sb.from("pwe_payments").select("*").eq("wedding_id", w.id).order("paid_on");
  if (error) return (el.innerHTML = `<p class="msg err">${esc(errText(error))}</p>`);
  const cur = w.currency || "PYG", paid = ps.reduce((a, x) => a + Number(x.amount), 0), total = w.total_fee == null ? null : Number(w.total_fee);
  const pct = total ? Math.min(100, Math.round(paid / total * 100)) : 0;
  el.innerHTML = `<div class="grid g2">
    <section class="card"><h2>Pagos de la pareja</h2>
      <p class="muted">La pareja ve esta información en su espacio Novias de Ceci: lo que ya pagó y el saldo pendiente.</p>
      <dl class="fees-dl"><dt>Total</dt><dd>${total == null ? "Sin cargar" : fmtMoney(total, cur)}</dd><dt>Pagado</dt><dd>${fmtMoney(paid, cur)}</dd>
        <dt class="due">Saldo pendiente</dt><dd class="due">${total == null ? "—" : fmtMoney(Math.max(total - paid, 0), cur)}</dd></dl>
      ${total ? `<div class="bar" style="margin-top:14px"><i style="width:${pct}%"></i></div><p class="muted">${pct}% pagado${w.balance_due_on ? ` · saldo hasta el ${fmtDate(w.balance_due_on + "T12:00:00Z", "UTC")}` : ""}</p>` : `<p class="msg">Cargá el total en “Datos y portada” para calcular el saldo.</p>`}
      ${ps.length ? `<table class="table" style="margin-top:12px"><thead><tr><th>Fecha</th><th>Concepto</th><th>Medio</th><th style="text-align:right">Monto</th><th></th></tr></thead><tbody>
        ${ps.map((x) => `<tr><td>${fmtDate(x.paid_on + "T12:00:00Z", "UTC")}</td><td>${esc(x.concept)}</td><td>${esc(x.method || "—")}</td><td style="text-align:right">${fmtMoney(x.amount, cur)}</td>
          <td><button class="btn sm danger" data-delpay="${x.id}">Borrar</button></td></tr>`).join("")}</tbody></table>` : `<p class="muted">Todavía no hay pagos cargados.</p>`}
    </section>
    <section class="card" style="align-self:start"><h2>Registrar un pago</h2><form id="pf">
      <div class="row2"><label class="f"><span>Monto (${esc(cur)})</span><input type="text" inputmode="decimal" name="amount" required placeholder="0"></label>
      <label class="f"><span>Fecha</span><input type="date" name="paid_on" required value="${new Intl.DateTimeFormat("en-CA", { timeZone: w.time_zone }).format(new Date())}"></label></div>
      <label class="f"><span>Concepto</span><input type="text" name="concept" maxlength="80" list="concepts" value="${ps.length ? "Cuota" : "Seña"}" required></label>
      <datalist id="concepts"><option value="Seña"><option value="Cuota"><option value="Saldo final"></datalist>
      <label class="f"><span>Medio de pago (opcional)</span><input type="text" name="method" maxlength="40" list="methods" placeholder="Transferencia"></label>
      <datalist id="methods"><option value="Transferencia"><option value="Efectivo"><option value="Tarjeta"><option value="Giro"></datalist>
      <button class="btn" type="submit">Registrar pago</button></form><div id="pm"></div></section></div>`;
  $("#pf").onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(e.target), amount = money(fd.get("amount"));
    if (!amount || Number.isNaN(amount)) return ($("#pm").innerHTML = `<p class="msg err">Escribí un monto mayor a cero, solo con números.</p>`);
    if (total != null && paid + amount > total && !e.submitter.dataset.ok) { e.submitter.dataset.ok = 1; e.submitter.textContent = "Supera el total · registrar igual"; return; }
    e.submitter.disabled = true;
    const { error } = await sb.from("pwe_payments").insert({ wedding_id: w.id, amount, paid_on: fd.get("paid_on"), concept: fd.get("concept").trim() || "Pago", method: fd.get("method").trim() || null });
    if (error) { e.submitter.disabled = false; return ($("#pm").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`); }
    await tabPayments(); flash("Pago registrado. La pareja ya lo ve en su espacio.");
  };
  $$("[data-delpay]").forEach((b) => (b.onclick = async () => {
    if (!confirmInline(b, "¿Borrar?")) return;
    const { error } = await sb.from("pwe_payments").delete().eq("id", b.dataset.delpay);
    if (error) return flash(errText(error), "err");
    tabPayments();
  }));
}
function tabCard() {
  renderWelcomeTab($("#tab"), { wedding: st.w, user: st.user, onPhoneMissing: () => { st.tab = "datos"; viewWedding(st.w.id).then(() => $("[name=couple_phone]")?.focus()); } });
}

async function tabSoundtrack() {
  const el = $("#tab"); el.innerHTML = `<p class="loading">Cargando…</p>`;
  const { data: members } = await sb.from("pwe_members").select("user_id,email").eq("wedding_id", st.w.id);
  renderSoundtrack(el, { wedding: st.w, isAdmin: true, userId: st.user.id, members: members || [], timeZone: st.w.time_zone });
}

async function tabData() {
  const w = st.w, el = $("#tab");
  const [cover, priv, pays] = await Promise.all([signedUrl(w.cover_path, 600), sb.from("pwe_wedding_private").select("admin_notes").eq("wedding_id", w.id).maybeSingle(), sb.from("pwe_payments").select("amount").eq("wedding_id", w.id)]);
  w.paid = (pays.data || []).reduce((a, x) => a + Number(x.amount), 0);
  w.admin_notes = priv.data?.admin_notes || "";
  el.innerHTML = `<div class="grid g2">
    <section class="card"><h2>Datos de la boda</h2><form id="ef">${weddingFields(w)}<div id="em"></div><button class="btn" type="submit">Guardar cambios</button></form></section>
    <section class="card" style="align-self:start"><h2>Portada</h2>
      ${cover ? `<img class="cover-prev" src="${esc(cover)}" alt="Portada actual">` : `<div class="cover-prev" role="img" aria-label="Sin portada"></div>`}
      <p class="muted">JPG, PNG o WebP de hasta 8 MB. Es privada: solo la ven la pareja y el equipo.</p>
      <label class="btn ghost sm" style="cursor:pointer">Subir portada<input type="file" id="cv" accept="image/jpeg,image/png,image/webp" hidden></label>
      ${cover ? `<button class="btn ghost sm danger" type="button" id="cv-del">Quitar portada</button><p class="muted" style="font-size:.85rem;margin-top:8px">Al quitarla vuelve la portada por defecto (velo de noche para Novias de Ceci, atardecer para Orpheo).</p>` : ""}
      <div id="cm"></div></section></div>`;
  $("#ef").dataset.paid = w.paid; bindFees($("#ef"));
  $("#ef").onsubmit = async (e) => {
    e.preventDefault(); const b = e.submitter; b.disabled = true;
    const data = readWedding(e.target);
    const bad = feesInvalid(data); if (bad) { b.disabled = false; return ($("#em").innerHTML = `<p class="msg err">${esc(bad)}</p>`); }
    const dateChanged = data.wedding_at !== w.wedding_at;
    const { data: nw, error } = await sb.from("pwe_weddings").update(data).eq("id", w.id).select().single();
    b.disabled = false;
    if (error) return ($("#em").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`);
    const nr = await saveNotes(w.id, e.target);
    if (nr.error) return ($("#em").innerHTML = `<p class="msg err">Datos guardados, pero no la nota interna: ${esc(errText(nr.error))}</p>`);
    if (dateChanged) {
      // Reprograma las fechas límite de las tareas generadas desde plantillas.
      const { data: tps } = await sb.from("pwe_task_templates").select("id,offset_days");
      const { data: ts } = await sb.from("pwe_tasks").select("id,template_id").eq("wedding_id", w.id).not("template_id", "is", null);
      for (const t of ts || []) {
        const tp = (tps || []).find((x) => x.id === t.template_id); if (!tp) continue;
        await sb.from("pwe_tasks").update({ due_at: new Date(new Date(nw.wedding_at).getTime() + tp.offset_days * 86400000 > Date.now() || new Date(nw.wedding_at) < new Date() ? new Date(nw.wedding_at).getTime() + tp.offset_days * 86400000 : Date.now()).toISOString() }).eq("id", t.id);
      }
    }
    await sb.rpc("pwe_generate_tasks", { wid: w.id }); // suma tareas de servicios nuevos, sin duplicar
    await sb.rpc("pwe_generate_moments", { wid: w.id }); // suma momentos de servicios nuevos
    st.w = nw; viewWedding(w.id).then(() => flash("Cambios guardados."));
  };
  const del = $("#cv-del");
  if (del) del.onclick = async () => {
    if (!del.dataset.armed) { del.dataset.armed = 1; del.textContent = "¿Quitar? Tocá de nuevo"; setTimeout(() => { delete del.dataset.armed; del.textContent = "Quitar portada"; }, 4000); return; }
    del.disabled = true;
    const old = w.cover_path;
    const { error } = await sb.from("pwe_weddings").update({ cover_path: null }).eq("id", w.id);
    if (error) { del.disabled = false; return ($("#cm").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`); }
    if (old) await sb.storage.from("pwe-private").remove([old]);
    st.w.cover_path = null; tabData();
  };
  $("#cv").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 8 * 1024 * 1024) return ($("#cm").innerHTML = `<p class="msg err">La imagen supera 8 MB.</p>`);
    $("#cm").innerHTML = `<p class="msg">Subiendo…</p>`;
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[f.type] || "jpg";
    const path = `${w.id}/cover/portada-${Date.now()}.${ext}`;
    const up = await sb.storage.from("pwe-private").upload(path, f, { contentType: f.type, upsert: false });
    if (up.error) return ($("#cm").innerHTML = `<p class="msg err">${esc(errText(up.error))}</p>`);
    const old = w.cover_path;
    const { error } = await sb.from("pwe_weddings").update({ cover_path: path }).eq("id", w.id);
    if (error) return ($("#cm").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`);
    if (old) await sb.storage.from("pwe-private").remove([old]);
    st.w.cover_path = path; tabData();
  };
}

async function tabAccess() {
  const w = st.w, el = $("#tab");
  const [inv, mem] = await Promise.all([
    sb.from("pwe_invitations").select("*").eq("wedding_id", w.id).order("created_at", { ascending: false }),
    sb.from("pwe_members").select("*").eq("wedding_id", w.id),
  ]);
  if (inv.error || mem.error) return (el.innerHTML = `<p class="msg err">${esc(errText(inv.error || mem.error))}</p>`);
  const state = (i) => i.accepted_at ? ["Ya entró", "done"] : i.revoked_at ? ["Revocado", "revocada"] : new Date(i.expires_at) < new Date() ? ["Venció sin entrar", "vencida"] : ["Habilitado", "vigente"];
  el.innerHTML = `<div class="grid g2">
    <section class="card"><h2>Dar acceso a Novias de Ceci</h2>
      ${w.status !== "confirmed" ? `<p class="msg">La reserva no está confirmada: podés habilitar los correos, pero no van a poder entrar hasta que confirmes la reserva en “Datos”.</p>` : ""}
      <p class="muted">Cargá el Gmail de cada integrante. Cuando entre en elviolindececi.com → Novias de Ceci con “Ingresar con Google”, queda dentro de esta boda. Solo funciona con ese correo.</p>
      <form id="if"><label class="f"><span>Gmail del integrante</span><input type="email" name="email" required placeholder="nombre@gmail.com"></label>
      <label class="f"><span>Tiene que entrar dentro de</span><select name="days"><option value="14">14 días</option><option value="30">30 días</option><option value="60" selected>60 días</option></select></label>
      <button class="btn" type="submit">Dar acceso</button></form><div id="im"></div></section>
    <section class="card" style="align-self:start"><h2>Integrantes con acceso</h2>
      ${mem.data.length ? `<ul class="tasks">${mem.data.map((m) => `<li><div class="t"><b>${esc(m.email)}</b><small>${m.active ? "Activo" : "Sin acceso"} · desde ${fmtShort(m.joined_at, w.time_zone)}${m.welcome_seen_at ? " · leyó la bienvenida" : ""}</small></div>
        <button class="btn sm ${m.active ? "danger" : "ghost"}" data-mem="${m.user_id}" data-act="${m.active ? 0 : 1}">${m.active ? "Quitar acceso" : "Reactivar"}</button></li>`).join("")}</ul>` : `<p class="muted">Todavía nadie aceptó una invitación.</p>`}
    </section></div>
    <section class="card" style="margin-top:20px;overflow-x:auto"><h2>Accesos habilitados</h2>
      ${inv.data.length ? `<table class="table"><thead><tr><th>Correo</th><th>Estado</th><th>Habilitado</th><th>Entrar antes del</th><th></th></tr></thead><tbody>
      ${inv.data.map((i) => { const [t, c] = state(i); return `<tr><td>${esc(i.email)}</td><td><span class="st ${c}">${t}</span></td><td>${fmtShort(i.created_at, w.time_zone)}</td><td>${fmtShort(i.expires_at, w.time_zone)}</td>
        <td>${c === "vigente" ? `<button class="btn sm danger" data-rev="${i.id}">Revocar</button>` : ""}</td></tr>`; }).join("")}</tbody></table>` : `<p class="muted">Todavía no habilitaste ningún correo.</p>`}
    </section>`;
  $("#if").onsubmit = async (e) => {
    e.preventDefault(); const b = e.submitter; b.disabled = true;
    const fd = new FormData(e.target), email = fd.get("email").trim().toLowerCase();
    const { data: tok, error } = await sb.rpc("pwe_create_invitation", { wid: w.id, invite_email: email, valid_days: +fd.get("days") });
    b.disabled = false;
    if (error) return ($("#im").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`);
    const link = `${PORTAL_URL}?invitacion=${tok}`;
    const text = `¡Hola! Ya tienen habilitado su espacio privado de El Violín de Ceci, donde vamos a diseñar juntos la música de su boda 🤍\n\nEntrá a ${PORTAL_URL} y tocá “Ingresar con Google” con tu cuenta ${email}.`;
    $("#im").innerHTML = `<div class="msg ok"><b>Listo.</b> ${esc(email)} ya puede entrar en elviolindececi.com → <b>Novias de Ceci</b> con “Ingresar con Google”.
      <p style="margin:10px 0 0"><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}">Avisarle por WhatsApp</a>
      <a class="btn sm ghost" href="mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent("Tu acceso a Novias de Ceci · El Violín de Ceci")}&body=${encodeURIComponent(text)}">Avisarle por correo</a></p>
      <details style="margin-top:10px"><summary class="muted" style="cursor:pointer">Enlace directo (si no usa Gmail)</summary>
      <p class="muted" style="margin:6px 0 0">Se muestra una sola vez. Con este enlace puede entrar con su correo en lugar de Google.</p>
      <div class="copy-box"><input type="text" readonly value="${esc(link)}" id="lnk" aria-label="Enlace directo"><button class="btn sm" type="button" id="cp">Copiar</button></div></details></div>`;
    const bindCopy = () => { const c = $("#cp"); if (c) c.onclick = async () => { try { await navigator.clipboard.writeText(link); c.textContent = "Copiado"; } catch { $("#lnk").select(); } }; };
    bindCopy();
    e.target.reset();
    const keep = $("#im").innerHTML; await tabAccess(); $("#im").innerHTML = keep; bindCopy(); // refresca la tabla sin perder el aviso
  };
  $$("[data-rev]").forEach((b) => (b.onclick = async () => {
    if (!confirmInline(b, "¿Revocar?")) return;
    const { error } = await sb.rpc("pwe_revoke_invitation", { inv: b.dataset.rev });
    if (error) return flash(errText(error), "err");
    tabAccess();
  }));
  $$("[data-mem]").forEach((b) => (b.onclick = async () => {
    if (b.dataset.act === "0" && !confirmInline(b, "¿Confirmar?")) return;
    const { error } = await sb.from("pwe_members").update({ active: b.dataset.act === "1" }).eq("wedding_id", w.id).eq("user_id", b.dataset.mem);
    if (error) return flash(errText(error), "err");
    tabAccess();
  }));
}
// Confirmación en dos clics, sin diálogos del navegador.
function confirmInline(b, label) {
  if (b.dataset.armed) return true;
  const old = b.textContent; b.dataset.armed = 1; b.textContent = label;
  setTimeout(() => { delete b.dataset.armed; b.textContent = old; }, 3000);
  return false;
}

async function tabTasks() {
  const w = st.w, el = $("#tab");
  const { data: ts, error } = await sb.from("pwe_tasks").select("*").eq("wedding_id", w.id).order("sort");
  if (error) return (el.innerHTML = `<p class="msg err">${esc(errText(error))}</p>`);
  const ap = ts.filter((t) => t.applicable), done = ap.filter((t) => t.status === "done").length, pct = ap.length ? Math.round(done / ap.length * 100) : 0;
  el.innerHTML = `<section class="card"><h2>Journey · ${pct}% (${done} de ${ap.length})</h2><div class="bar"><i style="width:${pct}%"></i></div>
    <ul class="tasks">${ts.map((t) => `<li style="${t.applicable ? "" : "opacity:.5"}">
      <button class="chk ${t.status === "done" ? "done" : ""}" data-task="${t.id}" data-done="${t.status === "done" ? 1 : 0}" aria-label="Cambiar estado: ${esc(t.title)}">${t.status === "done" ? "✓" : ""}</button>
      <div class="t"><b>${esc(t.title)}</b><small>${esc(t.milestone)} · ${t.assignee === "couple" ? "Pareja" : "Ceci"}${t.due_at ? " · " + fmtShort(t.due_at, w.time_zone) : ""}${t.applicable ? "" : " · no aplica"}</small></div>
      <button class="link" data-app="${t.id}" data-v="${t.applicable ? 0 : 1}">${t.applicable ? "No aplica" : "Aplica"}</button></li>`).join("")}</ul></section>
    <section class="card" style="margin-top:20px"><h2>Agregar tarea</h2><form id="tf">
      <div class="row2"><label class="f"><span>Tarea</span><input type="text" name="title" required maxlength="160"></label>
      <label class="f"><span>Hito</span><input type="text" name="milestone" required maxlength="80" list="ms"></label></div>
      <datalist id="ms">${[...new Set(ts.map((t) => t.milestone))].map((m) => `<option value="${esc(m)}">`).join("")}</datalist>
      <div class="row2"><label class="f"><span>Responsable</span><select name="assignee"><option value="couple">Pareja</option><option value="admin">Ceci / equipo</option></select></label>
      <label class="f"><span>Fecha límite</span><input type="date" name="due"></label></div>
      <button class="btn" type="submit">Agregar</button></form><div id="tm"></div></section>`;
  $$("[data-task]").forEach((b) => (b.onclick = () => toggleTask(b, tabTasks)));
  $$("[data-app]").forEach((b) => (b.onclick = async () => {
    const { error } = await sb.from("pwe_tasks").update({ applicable: b.dataset.v === "1" }).eq("id", b.dataset.app);
    if (error) flash(errText(error), "err"); tabTasks();
  }));
  $("#tf").onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(e.target);
    const due = fd.get("due") ? zonedToIso(fd.get("due"), "23:59", w.time_zone) : null;
    const { error } = await sb.from("pwe_tasks").insert({ wedding_id: w.id, title: fd.get("title").trim(), milestone: fd.get("milestone").trim(), assignee: fd.get("assignee"), due_at: due, sort: (ts.at(-1)?.sort || 0) + 5 });
    if (error) return ($("#tm").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`);
    tabTasks();
  };
}

async function tabQuestionnaire() {
  const w = st.w, el = $("#tab");
  const [q, s, m] = await Promise.all([
    sb.from("pwe_questionnaire").select("*").eq("wedding_id", w.id),
    sb.from("pwe_questionnaire_status").select("*").eq("wedding_id", w.id).maybeSingle(),
    sb.from("pwe_members").select("user_id,email").eq("wedding_id", w.id),
  ]);
  if (q.error || s.error) return (el.innerHTML = `<p class="msg err">${esc(errText(q.error || s.error))}</p>`);
  const ans = Object.fromEntries(q.data.map((a) => [a.question_id, a]));
  const who = (u) => m.data?.find((x) => x.user_id === u)?.email || "";
  el.innerHTML = `<section class="card">
    <h2>Before the First Note</h2>
    <p>${s.data?.submitted_at ? `<span class="st done">Enviado</span> el ${fmtDate(s.data.submitted_at, w.time_zone, true)} por ${esc(who(s.data.submitted_by))}` : `<span class="st">Borrador</span> · ${q.data.filter((a) => a.answer.trim()).length} de 8 respondidas`}</p>
    ${s.data?.submitted_at ? `<p><button class="btn sm ghost" id="reopen">Reabrir para que puedan editar</button></p>` : ""}
    <dl class="q-review">${QUESTIONS.map((t, i) => { const a = ans[i + 1]; return `<dt>${i + 1}. ${esc(t)}</dt>${a?.answer?.trim() ? `<dd>${esc(a.answer)}<br><span class="muted">${esc(who(a.updated_by))} · ${fmtShort(a.updated_at, w.time_zone)}</span></dd>` : `<dd class="muted">Sin respuesta</dd>`}`; }).join("")}</dl></section>`;
  if ($("#reopen")) $("#reopen").onclick = async () => {
    const { error } = await sb.rpc("pwe_reopen_questionnaire", { wid: w.id });
    if (error) return flash(errText(error), "err");
    tabQuestionnaire(); flash("Cuestionario reabierto.");
  };
}

async function tabLetter() {
  const w = st.w, el = $("#tab");
  const { data } = await sb.from("pwe_settings").select("value").eq("key", "welcome_letter").maybeSingle();
  const base = data?.value || "";
  el.innerHTML = `<div class="grid g2">
    <section class="card"><h2>Carta para esta pareja</h2><p class="muted">Si la dejás vacía, se usa la carta general. Separá los párrafos con una línea en blanco.</p>
      <form id="lf"><textarea name="letter" rows="14" maxlength="6000">${esc(w.welcome_letter || "")}</textarea><p><button class="btn" type="submit">Guardar carta de la pareja</button></p></form><div id="lm"></div></section>
    <section class="card"><h2>Carta general</h2><p class="muted">Es la que reciben todas las parejas sin carta personalizada.</p>
      <form id="gf"><textarea name="letter" rows="14" maxlength="6000">${esc(base)}</textarea><p><button class="btn ghost" type="submit">Guardar carta general</button></p></form><div id="gm"></div></section></div>`;
  $("#lf").onsubmit = async (e) => {
    e.preventDefault(); const v = new FormData(e.target).get("letter").trim() || null;
    const { error } = await sb.from("pwe_weddings").update({ welcome_letter: v }).eq("id", w.id);
    $("#lm").innerHTML = error ? `<p class="msg err">${esc(errText(error))}</p>` : `<p class="msg ok">Guardada.</p>`;
    if (!error) st.w.welcome_letter = v;
  };
  $("#gf").onsubmit = async (e) => {
    e.preventDefault(); const v = new FormData(e.target).get("letter").trim();
    const { error } = await sb.from("pwe_settings").upsert({ key: "welcome_letter", value: v, updated_at: new Date().toISOString() });
    $("#gm").innerHTML = error ? `<p class="msg err">${esc(errText(error))}</p>` : `<p class="msg ok">Carta general guardada.</p>`;
  };
}

// Marca la tarea al instante y la confirma con el servidor; si falla, la revierte y explica por qué al lado.
async function toggleTask(b, refresh) {
  if (b.dataset.busy) return;
  b.dataset.busy = 1;
  const done = b.dataset.done !== "1";
  b.classList.toggle("done", done); b.textContent = done ? "✓" : ""; b.dataset.done = done ? "1" : "0";
  const { error } = await sb.rpc("pwe_set_task_done", { task: b.dataset.task, done });
  delete b.dataset.busy;
  if (error) {
    b.classList.toggle("done", !done); b.textContent = !done ? "✓" : ""; b.dataset.done = !done ? "1" : "0";
    const li = b.closest("li"); li.querySelector(".task-err")?.remove();
    li.querySelector(".t").insertAdjacentHTML("beforeend", `<small class="task-err" role="alert" style="color:var(--err)">No se pudo guardar: ${esc(errText(error))}</small>`);
    return;
  }
  refresh();
}

function fatal(t) { app.innerHTML = `<p class="loading" role="alert">${esc(t)}<br><br><button class="btn" onclick="location.reload()">Reintentar</button></p>`; }
