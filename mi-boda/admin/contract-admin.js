// Panel de Ceci · Contrato de cada boda: campos (se completan con la ficha y se pueden cambiar),
// texto solo para esta boda o modelo general, vista previa y constancia de las dos aceptaciones.
import { sb, $, $$, esc, errText } from "../pwe-core.js?v=8";

const fmtDT = (iso, tz) => new Intl.DateTimeFormat("es-PY", { dateStyle: "long", timeStyle: "short", timeZone: tz || "America/Asuncion" }).format(new Date(iso));
const FIELDS = [
  ["contratante_1", "Contratante 1 (nombre sugerido)"], ["contratante_2", "Contratante 2 (nombre sugerido)"],
  ["evento", "Evento"], ["detalle", "Detalle del servicio"], ["minutos", "Duración (minutos)"],
  ["fecha_evento", "Fecha del evento"], ["hora", "Hora"], ["lugar", "Lugar"], ["ciudad", "Ciudad"],
  ["monto", "Monto total (Gs.)"], ["monto_letras", "Monto en letras"], ["sena", "Seña (Gs.)"], ["sena_letras", "Seña en letras"],
];
const MARKS = ["{contratante_1}", "{ci_1}", "{contratante_2}", "{ci_2}", "{fecha_aceptacion}", ...FIELDS.slice(2).map(([k]) => `{${k}}`)];

export async function renderContractTab(el, w, onSaved) {
  el.innerHTML = `<p class="loading">Cargando contrato…</p>`;
  const [c, pv, tpl] = await Promise.all([
    sb.from("pwe_contracts").select("*").eq("wedding_id", w.id).maybeSingle(),
    sb.rpc("pwe_contract_preview", { wid: w.id }),
    sb.from("pwe_settings").select("value").eq("key", "contract_template").maybeSingle(),
  ]);
  const k = c.data, prev = pv.data || { body: "", missing: [], fields: {} };
  const sg = k ? await sb.from("pwe_contract_signatures").select("*").eq("contract_id", k.id) : { data: [] };
  const sigs = Object.fromEntries((sg.data || []).map((s) => [s.slot, s]));
  const auto = prev.fields || {}, ov = w.contract_overrides || {};
  const locked = !!k;
  el.innerHTML = `<div class="grid g2">
    <section class="card"><h2>Campos del contrato</h2>
      <p class="muted" style="margin-top:-6px">Se completan solos con la ficha de la boda. Escribí en cualquiera para cambiarlo solo en este contrato; dejalo vacío para volver a lo de la ficha.</p>
      <form id="kf">
        ${FIELDS.map(([key, label]) => `<label class="f"><span>${label}</span>${key === "detalle"
          ? `<textarea name="${key}" rows="2" maxlength="600" placeholder="${esc(auto[key] || "")}" ${locked ? "disabled" : ""}>${esc(ov[key] || "")}</textarea>`
          : `<input name="${key}" maxlength="200" placeholder="${esc(auto[key] || "Falta completar")}" value="${esc(ov[key] || "")}" ${locked ? "disabled" : ""}>`}</label>`).join("")}
        <div id="km"></div>${locked ? `<p class="muted">El contrato ya fue aceptado: para cambiarlo, anulá la aceptación.</p>` : `<button class="btn" type="submit">Guardar campos</button>`}
      </form>
      <h2 style="margin-top:26px">Estado</h2>
      ${k ? `<div class="ceci-note"><span class="eyebrow">${sigs[1] && sigs[2] ? "Aceptado por los dos" : "Falta una aceptación"}</span>
          ${[1, 2].map((n) => { const s = sigs[n], nm = n === 1 ? k.signer1_name : k.signer2_name, ci = n === 1 ? k.signer1_ci : k.signer2_ci;
            return `<p style="margin:8px 0 0">${s ? "✓" : "○"} <b>${esc(nm)}</b> · C.I. ${esc(ci)}${s ? `<br><small>${esc(s.accepted_email || "")} · ${esc(fmtDT(s.accepted_at, w.time_zone))}${s.ip ? ` · IP ${esc(s.ip)}` : ""}</small>` : `<br><small class="muted">Pendiente</small>`}</p>`; }).join("")}
          <p style="margin:8px 0 0"><small class="muted">Huella SHA-256: ${esc(k.body_sha256)}</small></p></div>
        <p style="margin-top:12px"><button class="btn sm ghost danger" type="button" id="k-void">Anular aceptación</button> <span class="muted" style="font-size:.85rem">Solo si hubo un error: tendrán que volver a aceptarlo.</span></p>`
        : w.contract_signed_on ? `<p>Firmado en papel el ${esc(w.contract_signed_on)} (marcado en “Datos”).</p>`
        : `<p class="muted">Todavía no lo aceptaron. Lo ven en Novias VIP → <b>Su contrato</b>.${prev.missing?.length ? `<br><b style="color:#A3402A">Falta completar: ${esc(prev.missing.join(", "))}.</b> Hasta entonces no pueden aceptarlo.` : ""}</p>`}
    </section>
    <section class="card"><h2>${k ? "Texto aceptado" : "Vista previa"}</h2><div class="ct-pre">${esc(prev.body)}</div></section>
  </div>
  ${locked ? "" : `<details class="card" style="margin-top:18px" ${w.contract_text ? "open" : ""}><summary style="cursor:pointer"><b>Texto solo para esta boda</b> <span class="muted">${w.contract_text ? "(personalizado)" : "(hoy usa el modelo general)"}</span></summary>
    <p class="muted" style="margin:10px 0">Si lo cambiás acá, solo afecta a esta boda. Marcadores: ${MARKS.map((m) => `<code>${m}</code>`).join(" ")}</p>
    <textarea id="k-own" rows="18" style="width:100%;font-family:inherit;font-size:.9rem;line-height:1.5"></textarea>
    <p style="margin-top:10px"><button class="btn sm" type="button" id="k-own-save">Guardar para esta boda</button> ${w.contract_text ? `<button class="btn sm ghost" type="button" id="k-own-reset">Volver al modelo general</button>` : ""} <span id="k-own-msg" class="muted"></span></p></details>`}
  <details class="card" style="margin-top:18px"><summary style="cursor:pointer"><b>Modelo general del contrato</b> <span class="muted">(para todas las bodas)</span></summary>
    <p class="muted" style="margin:10px 0">Marcadores que se completan solos: ${MARKS.map((m) => `<code>${m}</code>`).join(" ")}. Los contratos ya aceptados no cambian.</p>
    <textarea id="k-tpl" rows="18" style="width:100%;font-family:inherit;font-size:.9rem;line-height:1.5"></textarea>
    <p style="margin-top:10px"><button class="btn sm" type="button" id="k-tpl-save">Guardar modelo general</button> <span id="k-tpl-msg" class="muted"></span></p>
    <p class="muted" style="font-size:.85rem">Antes de usarlo con clientas, que lo revise un abogado.</p></details>`;
  const model = tpl.data?.value || "";
  $("#k-tpl").value = model;
  if ($("#k-own")) $("#k-own").value = w.contract_text || model;
  const again = () => renderContractTab(el, w, onSaved);
  if (!locked) $("#kf").onsubmit = async (e) => {
    e.preventDefault(); const b = e.submitter; b.disabled = true; const fd = new FormData(e.target);
    const o = {}; FIELDS.forEach(([key]) => { const v = String(fd.get(key) || "").trim(); if (v) o[key] = v; });
    const mins = parseInt(o.minutos, 10);
    const row = { contract_overrides: o, contract_minutes: Number.isFinite(mins) && mins > 0 ? Math.min(mins, 1440) : w.contract_minutes ?? null };
    const { error } = await sb.from("pwe_weddings").update(row).eq("id", w.id);
    if (error) { b.disabled = false; $("#km").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`; return; }
    Object.assign(w, row); onSaved?.(); again();
  };
  const v = $("#k-void");
  if (v) v.onclick = async () => {
    if (!v.dataset.armed) { v.dataset.armed = 1; v.textContent = "¿Anular? Tocá de nuevo"; setTimeout(() => { delete v.dataset.armed; v.textContent = "Anular aceptación"; }, 4000); return; }
    const { error } = await sb.from("pwe_contracts").delete().eq("id", k.id);
    if (error) { v.insertAdjacentHTML("afterend", `<span class="msg err">${esc(errText(error))}</span>`); return; }
    await sb.from("pwe_weddings").update({ contract_signed_on: null }).eq("id", w.id); w.contract_signed_on = null; again();
  };
  const saveOwn = async (txt, msg) => {
    const { error } = await sb.from("pwe_weddings").update({ contract_text: txt }).eq("id", w.id);
    if (error) { $("#k-own-msg").textContent = errText(error); return; }
    w.contract_text = txt; again();
  };
  if ($("#k-own-save")) $("#k-own-save").onclick = () => { const txt = $("#k-own").value.trim(); if (txt.length < 200) { $("#k-own-msg").textContent = "El texto parece incompleto."; return; } saveOwn(txt === model.trim() ? null : txt); };
  if ($("#k-own-reset")) $("#k-own-reset").onclick = () => saveOwn(null);
  $("#k-tpl-save").onclick = async (e) => {
    const txt = $("#k-tpl").value.trim(); if (txt.length < 200) { $("#k-tpl-msg").textContent = "El texto parece incompleto."; return; }
    e.target.disabled = true;
    const { error } = await sb.from("pwe_settings").upsert({ key: "contract_template", value: txt }, { onConflict: "key" });
    e.target.disabled = false;
    if (error) { $("#k-tpl-msg").textContent = errText(error); return; }
    again();
  };
}
