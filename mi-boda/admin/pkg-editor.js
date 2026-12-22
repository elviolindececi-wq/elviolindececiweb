// Editor de paquetes (se usa en "Contenido de propuestas" y en cada presupuesto).
// Cada paquete: línea, nombre, para qué es, precio, instrumentos, qué incluye (tildado o no) y si es la recomendada.
import { $, $$, esc } from "../pwe-core.js?v=11";
import * as Q from "../quote.js?v=10";

export function money(v) {
  v = String(v ?? "").trim(); if (!v) return 0;
  v = v.replace(/\s/g, "");
  if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, "").replace(",", "."); else v = v.replace(/[.,](?=\d{3}(\D|$))/g, "");
  const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : NaN;
}
const fmtIn = (n, cur = "PYG") => (n ? new Intl.NumberFormat("es-PY", { maximumFractionDigits: cur === "PYG" ? 0 : 2 }).format(n) : "");
const LINE_CODES = ["esencial", "signature", "xv", "custom"];
const lineText = (ln) => (LINE_CODES.includes(ln) ? Q.LINES[ln].short : ln || "");
const lineCode = (txt) => { const t = String(txt || "").trim(); return LINE_CODES.find((c) => Q.LINES[c].short.toLowerCase() === t.toLowerCase()) || t; };
let seq = 0;
const chipI = (name, on) => `<label class="pk-chip"><input type="checkbox" class="pk-i" value="${esc(name)}" ${on ? "checked" : ""}> ${esc(name)}</label>`;
const chipC = (x) => `<span class="pk-chip pk-c"><input type="checkbox" class="pk-con" ${x.on ? "checked" : ""} aria-label="Incluido"><input class="pk-ct" value="${esc(x.t)}" maxlength="80" aria-label="Qué incluye"><button type="button" class="pk-x" aria-label="Quitar">×</button></span>`;

export function newCustom() { return { kind: "option", key: "custom-" + Date.now().toString(36), line: "custom", tier: "A medida", scope: "", amount: 0, featured: false, instruments: [], includes: [{ t: "Sonido profesional y traslado", on: true }] }; }

// pkgs: [{...paquete, _on: bool}] · opts: { cur, instruments: vocabulario, withShow: muestra tilde "Mostrar" }
export function pkgCard(p, { cur = "PYG", instruments = [], withShow = false, group = "pkrec" } = {}) {
  const id = "pk" + ++seq, inst = [...new Set([...instruments, ...(p.instruments || [])])];
  return `<div class="pk ${p.featured ? "rec" : ""} ${withShow && !p._on ? "off" : ""}" data-key="${esc(p.key || id)}">
    <div class="pk-head">${withShow ? `<label class="pk-show"><input type="checkbox" class="pk-on" ${p._on ? "checked" : ""}> Mostrar</label>` : ""}
      <label class="pk-recl"><input type="radio" name="${group}" class="pk-rec" ${p.featured ? "checked" : ""}> Recomendada</label>
      <button type="button" class="link pk-del">Quitar</button></div>
    <div class="row2"><label class="f"><span>Línea</span><input class="pk-line" list="pk-lines" maxlength="60" value="${esc(lineText(p.line))}" placeholder="Esencial · violín"></label>
    <label class="f"><span>Nombre</span><input class="pk-tier" maxlength="40" value="${esc(p.tier)}" placeholder="Clásico"></label></div>
    <div class="row2"><label class="f"><span>Para qué es</span><input class="pk-scope" maxlength="120" value="${esc(p.scope)}" placeholder="Ceremonia religiosa y civil"></label>
    <label class="f"><span>Precio</span><input class="pk-amt" inputmode="decimal" value="${fmtIn(p.amount, cur)}" placeholder="0"></label></div>
    <p class="pk-lbl">Instrumentos</p>
    <div class="pk-chips pk-insts">${inst.map((n) => chipI(n, (p.instruments || []).includes(n))).join("")}<input class="pk-addi" placeholder="+ Otro instrumento" maxlength="30" aria-label="Agregar instrumento"></div>
    <p class="pk-lbl">Incluye <small>(destildá lo que no incluye: se muestra tachado en gris)</small></p>
    <div class="pk-chips pk-incs">${(p.includes || []).map(chipC).join("")}<input class="pk-addc" placeholder="+ Agregar ítem" maxlength="80" aria-label="Agregar ítem"></div>
  </div>`;
}
export const linesDatalist = () => `<datalist id="pk-lines">${LINE_CODES.map((c) => `<option value="${esc(Q.LINES[c].short)}">`).join("")}</datalist>`;

export function bindPkgs(root, onChange = () => {}) {
  root.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !e.target.matches(".pk-addi,.pk-addc")) return;
    e.preventDefault(); addFrom(e.target);
  });
  root.addEventListener("change", (e) => {
    if (e.target.matches(".pk-addi,.pk-addc")) addFrom(e.target);
    if (e.target.matches(".pk-on")) e.target.closest(".pk").classList.toggle("off", !e.target.checked);
    if (e.target.matches(".pk-rec")) $$(".pk", root).forEach((k) => k.classList.toggle("rec", $(".pk-rec", k).checked));
    onChange();
  });
  root.addEventListener("input", (e) => { if (e.target.matches(".pk-amt,.pk-tier")) onChange(); });
  root.addEventListener("click", (e) => {
    if (e.target.matches(".pk-x")) { e.target.closest(".pk-c").remove(); onChange(); }
    if (e.target.matches(".pk-del")) { e.target.closest(".pk").remove(); onChange(); }
  });
  function addFrom(inp) {
    const v = inp.value.trim(); if (!v) return;
    const wrap = inp.parentElement, html = inp.matches(".pk-addi") ? chipI(v, true) : chipC({ t: v, on: true });
    inp.insertAdjacentHTML("beforebegin", html); inp.value = ""; onChange();
  }
}

// Devuelve los paquetes (con withShow, solo los tildados en "Mostrar"). bad=true si hay un precio inválido.
export function readPkgs(root, { withShow = false } = {}) {
  let bad = false;
  const list = $$(".pk", root).filter((k) => !withShow || $(".pk-on", k)?.checked).map((k) => {
    const amount = money($(".pk-amt", k).value); if (Number.isNaN(amount)) bad = true;
    const line = lineCode($(".pk-line", k).value), tier = $(".pk-tier", k).value.trim();
    return { kind: "option", key: k.dataset.key, line, tier, label: Q.optionLabel({ line, tier }), scope: $(".pk-scope", k).value.trim(), amount,
      featured: $(".pk-rec", k).checked, instruments: $$(".pk-i", k).filter((x) => x.checked).map((x) => x.value),
      includes: $$(".pk-c", k).map((c) => ({ t: $(".pk-ct", c).value.trim(), on: $(".pk-con", c).checked })).filter((x) => x.t) };
  });
  return { list, bad };
}
