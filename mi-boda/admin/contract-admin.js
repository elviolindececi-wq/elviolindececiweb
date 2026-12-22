// Panel de Ceci · Contrato de cada boda: datos del contrato, vista previa, constancia de aceptación y texto modelo.
import { sb, $, esc, errText } from "../pwe-core.js?v=8";

const fmtDT = (iso, tz) => new Intl.DateTimeFormat("es-PY", { dateStyle: "long", timeStyle: "short", timeZone: tz || "America/Asuncion" }).format(new Date(iso));
const MARKS = ["{contratante}", "{ci}", "{fecha_aceptacion}", "{evento}", "{minutos}", "{detalle}", "{fecha_evento}", "{hora}", "{lugar}", "{ciudad}", "{monto}", "{monto_letras}", "{sena}", "{sena_letras}"];

export async function renderContractTab(el, w, onSaved) {
  el.innerHTML = `<p class="loading">Cargando contrato…</p>`;
  const [c, pv] = await Promise.all([
    sb.from("pwe_contracts").select("*").eq("wedding_id", w.id).maybeSingle(),
    sb.rpc("pwe_contract_preview", { wid: w.id, p_name: "", p_ci: "" }),
  ]);
  const k = c.data, prev = pv.data || { body: "", missing: [] };
  const dep = w.contract_deposit ?? (w.total_fee ? Math.round(Number(w.total_fee) / 2) : "");
  el.innerHTML = `<div class="grid g2">
    <section class="card"><h2>Datos del contrato</h2>
      <form id="kf">
        <div class="row2"><label class="f"><span>Duración de la presentación (minutos)</span><input type="number" name="contract_minutes" min="1" max="1440" value="${w.contract_minutes ?? ""}" placeholder="Ej.: 60"></label>
        <label class="f"><span>Seña (Gs.) · vacío = 50 % del total</span><input type="number" name="contract_deposit" min="0" step="1000" value="${w.contract_deposit ?? ""}" placeholder="${dep}"></label></div>
        <label class="f"><span>Detalle del servicio (vacío = nombre del paquete)</span><textarea name="contract_detail" rows="3" maxlength="600" placeholder="Ej.: Ceremonia religiosa (9 momentos), violín y piano en vivo, sonido y traslado incluidos.">${esc(w.contract_detail || "")}</textarea></label>
        <p class="muted" style="margin:0 0 12px">El monto total, la fecha, la hora y el lugar salen de “Datos y portada”.</p>
        <div id="km"></div><button class="btn" type="submit">Guardar</button>
      </form>
      <h2 style="margin-top:26px">Estado</h2>
      ${k ? `<div class="ceci-note"><span class="eyebrow">Aceptado en línea</span>
          <p style="margin:6px 0 0">${esc(k.signer_name)} · C.I. ${esc(k.signer_ci)}<br>${esc(k.accepted_email || "")}<br>${esc(fmtDT(k.accepted_at, w.time_zone))}${k.ip ? ` · IP ${esc(k.ip)}` : ""}<br><small class="muted">Huella SHA-256: ${esc(k.body_sha256)}</small></p></div>
        <p style="margin-top:12px"><button class="btn sm ghost danger" type="button" id="k-void">Anular aceptación</button> <span class="muted" style="font-size:.85rem">Solo si hubo un error: la pareja tendrá que volver a aceptarlo.</span></p>`
        : w.contract_signed_on ? `<p>Firmado en papel el ${esc(w.contract_signed_on)} (marcado en “Datos”).</p>`
        : `<p class="muted">Todavía no lo aceptaron. Lo ven en Novias VIP → <b>Su contrato</b>.${prev.missing?.length ? `<br><b style="color:#A3402A">Falta completar: ${esc(prev.missing.join(", "))}.</b> Hasta entonces no pueden aceptarlo.` : ""}</p>`}
    </section>
    <section class="card"><h2>${k ? "Texto aceptado" : "Vista previa"}</h2><div class="ct-pre">${esc(k ? k.body : prev.body)}</div></section>
  </div>
  <details class="card" style="margin-top:18px"><summary style="cursor:pointer"><b>Texto modelo del contrato</b> <span class="muted">(vale para todas las bodas nuevas)</span></summary>
    <p class="muted" style="margin:10px 0">Marcadores que se completan solos: ${MARKS.map((m) => `<code>${m}</code>`).join(" ")}. Los contratos ya aceptados no cambian.</p>
    <textarea id="k-tpl" rows="18" style="width:100%;font-family:inherit;font-size:.9rem;line-height:1.5"></textarea>
    <p style="margin-top:10px"><button class="btn sm" type="button" id="k-tpl-save">Guardar texto modelo</button> <span id="k-tpl-msg" class="muted"></span></p>
    <p class="muted" style="font-size:.85rem">Antes de usarlo con clientas, que lo revise un abogado.</p></details>`;
  const tpl = await sb.from("pwe_settings").select("value").eq("key", "contract_template").maybeSingle();
  $("#k-tpl").value = tpl.data?.value || "";
  $("#kf").onsubmit = async (e) => {
    e.preventDefault(); const b = e.submitter; b.disabled = true; const fd = new FormData(e.target);
    const num = (v) => (String(v).trim() === "" ? null : Number(v));
    const row = { contract_minutes: num(fd.get("contract_minutes")), contract_deposit: num(fd.get("contract_deposit")), contract_detail: fd.get("contract_detail").trim() || null };
    const { error } = await sb.from("pwe_weddings").update(row).eq("id", w.id);
    if (error) { b.disabled = false; $("#km").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`; return; }
    Object.assign(w, row); onSaved?.(); renderContractTab(el, w, onSaved);
  };
  const v = $("#k-void");
  if (v) v.onclick = async () => {
    if (!v.dataset.armed) { v.dataset.armed = 1; v.textContent = "¿Anular? Tocá de nuevo"; setTimeout(() => { delete v.dataset.armed; v.textContent = "Anular aceptación"; }, 4000); return; }
    const { error } = await sb.from("pwe_contracts").delete().eq("id", k.id);
    if (!error) await sb.from("pwe_weddings").update({ contract_signed_on: null }).eq("id", w.id);
    if (error) { v.insertAdjacentHTML("afterend", `<span class="msg err">${esc(errText(error))}</span>`); return; }
    w.contract_signed_on = null; renderContractTab(el, w, onSaved);
  };
  $("#k-tpl-save").onclick = async (e) => {
    const txt = $("#k-tpl").value.trim(); if (txt.length < 200) { $("#k-tpl-msg").textContent = "El texto parece incompleto."; return; }
    e.target.disabled = true;
    const { error } = await sb.from("pwe_settings").upsert({ key: "contract_template", value: txt }, { onConflict: "key" });
    e.target.disabled = false; $("#k-tpl-msg").textContent = error ? errText(error) : "Guardado. Las vistas previas ya usan el texto nuevo.";
    if (!error && !k) renderContractTab(el, w, onSaved);
  };
}
