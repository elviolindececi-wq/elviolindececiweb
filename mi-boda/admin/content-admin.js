// Panel de Ceci · Contenido de las propuestas (lo que ve el cliente en el link y en el PDF).
// Un contenido por tipo (bodas, XV, corporativos): secciones visibles, orden, textos, fotos, video, paquetes, equipos y testimonios.
import { sb, $, $$, esc, errText } from "../pwe-core.js?v=11";
import { CONTENT_TYPES, SECTIONS, INSTRUMENTS, mergeContent, defaultContent, isAudio } from "../proposal-content.js?v=4";
import { pkgCard, bindPkgs, readPkgs, newCustom, linesDatalist } from "./pkg-editor.js?v=6";

const SB_URL = "https://otpuehfoxrlhjskncebz.supabase.co";
const publicUrl = (path) => `${SB_URL}/storage/v1/object/public/pwe-public/${path}`;
const abs = (u) => (u && u.startsWith("/") ? u : u || "");

// Campos de cada sección: [clave, etiqueta, tipo] · tipos: text, area, img, url, list, pkgs, lines, csv
const F = {
  portada: [["photo", "Foto de portada", "img"], ["credit", "Crédito de la foto (opcional)", "text"], ["eyebrow", "Texto chico de arriba", "text"], ["cta", "Botón", "text"]],
  carta: [["eyebrow", "Título chico", "text"], ["text", "Carta base (podés usar {p1}, {p2}, {nombres} y {fecha})", "area"], ["photo", "Foto", "img"], ["firma", "Firma", "text"]],
  video: [["eyebrow", "Título chico", "text"], ["title", "Título", "text"], ["text", "Texto", "area"], ["url", "Link del video (Instagram o YouTube)", "url"], ["cover", "Portada del video", "img"],
    ["songs", "Canciones para escuchar", "list", [["title", "Tema", "text"], ["moment", "Momento", "text"], ["url", "Audio del tema", "audio"]]]],
  galeria: [["eyebrow", "Título chico", "text"], ["title", "Título", "text"], ["text", "Texto (opcional)", "area"],
    ["items", "Fotos de novios", "list", [["photo", "Foto", "img"], ["names", "Nombres de la pareja", "text"], ["credit", "Fotógrafo (opcional)", "text"]]]],
  paquetes: [["eyebrow", "Título chico", "text"], ["title", "Título", "text"], ["text", "Texto", "area"], ["items", "Paquetes base", "pkgs"]],
  amedida: [["eyebrow", "Título chico", "text"], ["title", "Texto", "area"], ["instruments", "Instrumentos que se muestran (separados por coma)", "csv"], ["cta", "Botón", "text"]],
  equipos: [["eyebrow", "Título chico", "text"], ["title", "Título", "text"], ["text", "Texto", "area"],
    ["items", "Equipos", "list", [["photo", "Foto", "img"], ["name", "Nombre", "text"], ["desc", "Descripción", "text"], ["qty", "Cantidad", "text"]]]],
  testimonios: [["eyebrow", "Título chico", "text"], ["title", "Título", "text"], ["items", "Testimonios", "list", [["text", "Lo que dijeron", "area"], ["name", "Nombre", "text"]]]],
  vip: [["eyebrow", "Título chico", "text"], ["title", "Título", "text"], ["text", "Texto", "area"], ["bullets", "Puntos (uno por línea)", "lines"]],
  pasos: [["eyebrow", "Título chico", "text"], ["items", "Pasos", "list", [["title", "En negrita", "text"], ["text", "Resto del texto", "text"]]]],
  cierre: [["eyebrow", "Título chico", "text"], ["title", "Título (con {fecha})", "text"], ["text", "Texto", "area"]],
};
const NOTE = { pasos: "La columna “Importante” sale de las condiciones de cada presupuesto.", vip: "Solo se muestra en bodas en las que toca Ceci.", paquetes: "Estos son los paquetes con los que arranca cada presupuesto nuevo. En cada presupuesto podés cambiarlos o sumar uno a medida." };

async function resizeImage(file, max = 1600) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const png = file.type === "image/png";
  return new Promise((ok) => c.toBlob((b) => ok({ blob: b, ext: png ? "png" : "webp", type: png ? "image/png" : "image/webp" }), png ? "image/png" : "image/webp", 0.86));
}

export async function viewContent(shell, flash) {
  const type = sessionStorage.getItem("ct_type") || "boda";
  shell(`<p class="loading">Cargando contenido…</p>`);
  const r = await sb.from("pwe_content").select("data,updated_at").eq("event_type", type).maybeSingle();
  if (r.error) return shell(`<p class="msg err">${esc(errText(r.error))}</p>`);
  let c = mergeContent(type, r.data?.data), sel = sessionStorage.getItem("ct_sel") || "paquetes", dirty = false;

  const fieldHtml = (val, [k, label, kind, sub], path) => {
    const name = `${path}${k}`;
    if (kind === "area") return `<label class="f"><span>${label}</span><textarea data-f="${name}" rows="4" maxlength="3000">${esc(val ?? "")}</textarea></label>`;
    if (kind === "lines") return `<label class="f"><span>${label}</span><textarea data-f="${name}" data-kind="lines" rows="4">${esc((val || []).join("\n"))}</textarea></label>`;
    if (kind === "csv") return `<label class="f"><span>${label}</span><input data-f="${name}" data-kind="csv" value="${esc((val || []).join(", "))}"></label>`;
    if (kind === "img") return `<div class="f ct-img"><span>${label}</span><div class="ct-imgrow">${val ? `<img src="${esc(abs(val))}" alt="">` : `<div class="ct-noimg">Sin foto</div>`}
      <label class="btn ghost sm">Subir foto<input type="file" accept="image/jpeg,image/png,image/webp" data-up="${name}" hidden></label>${val ? `<button type="button" class="link" data-clear="${name}">Quitar</button>` : ""}</div>
      <input type="hidden" data-f="${name}" value="${esc(val || "")}"></div>`;
    if (kind === "audio") return `<div class="f ct-img"><span>${label}</span><div class="ct-imgrow">${isAudio(val) ? `<audio controls preload="none" src="${esc(abs(val))}"></audio>` : `<div class="ct-noimg" style="width:auto;height:auto;padding:10px 14px">Sin audio</div>`}
      <label class="btn ghost sm">Subir MP3<input type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/ogg" data-upa="${name}" hidden></label></div>
      <label class="f" style="margin-top:6px"><span>o un link (Spotify, YouTube…)</span><input data-f="${name}" maxlength="400" value="${esc(val || "")}" placeholder="https://…"></label></div>`;
    if (kind === "list") return `<div class="ct-list" data-list="${name}"><p class="pk-lbl">${label}</p>${(val || []).map((it, i) => `<div class="ct-li"><div class="ct-li-act"><b>${i + 1}</b>
        <button type="button" class="link" data-mv="${name}:${i}:-1" aria-label="Subir">↑</button><button type="button" class="link" data-mv="${name}:${i}:1" aria-label="Bajar">↓</button>
        <button type="button" class="link" data-rm="${name}:${i}">Quitar</button></div>${sub.map((f) => fieldHtml(it[f[0]], f, `${name}.${i}.`)).join("")}</div>`).join("")}
      <button type="button" class="btn ghost sm" data-add="${name}">+ Agregar</button></div>`;
    if (kind === "pkgs") return `<div id="ct-pkgs">${(val || []).map((p) => pkgCard(p, { instruments: [...new Set([...(c.amedida.instruments || []), ...INSTRUMENTS])], group: "ctrec" })).join("")}</div>${linesDatalist()}
      <p><button type="button" class="btn ghost sm" id="ct-addpk">+ Agregar paquete</button></p>`;
    return `<label class="f"><span>${label}</span><input data-f="${name}" ${kind === "url" ? 'type="url" placeholder="https://…"' : ""} maxlength="400" value="${esc(val ?? "")}"></label>`;
  };

  const get = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), c);
  const set = (path, v) => { const ks = path.split("."), last = ks.pop(); ks.reduce((o, k) => o[k], c)[last] = v; };
  // Vuelca lo que hay en pantalla al objeto c (antes de redibujar o guardar)
  const collect = () => {
    $$("[data-f]").forEach((el) => {
      const k = el.dataset.f, v = el.value;
      set(k, el.dataset.kind === "lines" ? v.split("\n").map((s) => s.trim()).filter(Boolean) : el.dataset.kind === "csv" ? v.split(",").map((s) => s.trim()).filter(Boolean) : v);
    });
    if ($("#ct-pkgs")) { const { list, bad } = readPkgs($("#ct-pkgs")); if (bad) throw new Error("Revisá los precios de los paquetes: usá solo números."); c.paquetes.items = list.map(({ kind, label, ...p }) => p); }
  };

  const draw = () => {
    const vis = (id) => !(c.hidden || []).includes(id);
    shell(`<header class="page-head"><div><p class="eyebrow">Contenido</p><h1>Contenido de las propuestas</h1>
      <p class="muted" style="max-width:680px">Lo que cambies acá aparece en todas las propuestas (link y PDF). En cada presupuesto podés ajustar precios, la recomendada y la carta para esa pareja.</p></div></header>
      <div class="seg" role="tablist" style="margin-bottom:18px">${Object.entries(CONTENT_TYPES).map(([k, v]) => `<button type="button" role="tab" data-ct="${k}" class="${k === type ? "on" : ""}" aria-selected="${k === type}">${v}</button>`).join("")}</div>
      <div class="ct-grid">
        <section class="card ct-secs"><p class="pk-lbl" style="margin-top:0">Secciones (en orden)</p>
        ${c.order.map((id, i) => { const s = SECTIONS.find((x) => x[0] === id); return `<div class="ct-sec ${id === sel ? "on" : ""}" data-sel="${id}">
          <span class="ct-ord"><button type="button" class="link" data-ord="${i}:-1" aria-label="Subir ${esc(s[1])}">↑</button><button type="button" class="link" data-ord="${i}:1" aria-label="Bajar ${esc(s[1])}">↓</button></span>
          <button type="button" class="ct-name" data-pick="${id}"><b>${esc(s[1])}</b><small>${esc(s[2])}</small></button>
          <label class="ct-vis"><input type="checkbox" data-vis="${id}" ${vis(id) ? "checked" : ""}> Visible</label></div>`; }).join("")}
        </section>
        <section class="card ct-ed"><h2>${esc(SECTIONS.find((x) => x[0] === sel)[1])}</h2>${NOTE[sel] ? `<p class="muted">${NOTE[sel]}</p>` : ""}
          ${F[sel].map((f) => fieldHtml(c[sel][f[0]], f, `${sel}.`)).join("")}
          <div id="ctm"></div>
          <div class="wc-actions" style="justify-content:space-between;margin-top:18px"><button type="button" class="link" id="ct-reset">Volver a los textos de fábrica de esta sección</button>
          <span style="display:flex;gap:10px"><a class="btn ghost" href="../propuesta/?demo=${type}" target="_blank" rel="noopener">Vista previa</a><button type="button" class="btn" id="ct-save">Guardar cambios</button></span></div>
          ${r.data?.updated_at ? `<p class="muted" style="font-size:.8rem;margin-top:10px">Última edición: ${new Date(r.data.updated_at).toLocaleString("es-PY")}</p>` : ""}
        </section></div>`);
    bind();
  };

  const guard = (fn) => () => { try { collect(); } catch (e) { return flash(e.message, "err"); } fn(); };
  function bind() {
    $$("[data-ct]").forEach((b) => (b.onclick = () => { if (dirty && !confirmLeave(b)) return; sessionStorage.setItem("ct_type", b.dataset.ct); viewContent(shell, flash); }));
    $$("[data-pick]").forEach((b) => (b.onclick = guard(() => { sel = b.dataset.pick; sessionStorage.setItem("ct_sel", sel); draw(); })));
    $$("[data-vis]").forEach((x) => (x.onchange = () => { const h = new Set(c.hidden || []); x.checked ? h.delete(x.dataset.vis) : h.add(x.dataset.vis); c.hidden = [...h]; dirty = true; }));
    $$("[data-ord]").forEach((b) => (b.onclick = guard(() => { const [i, d] = b.dataset.ord.split(":").map(Number), j = i + d; if (j < 0 || j >= c.order.length) return; [c.order[i], c.order[j]] = [c.order[j], c.order[i]]; dirty = true; draw(); })));
    $$("[data-add]").forEach((b) => (b.onclick = guard(() => { const l = get(b.dataset.add) || []; l.push({}); set(b.dataset.add, l); dirty = true; draw(); })));
    $$("[data-rm]").forEach((b) => (b.onclick = guard(() => { const [p, i] = b.dataset.rm.split(":"); get(p).splice(+i, 1); dirty = true; draw(); })));
    $$("[data-mv]").forEach((b) => (b.onclick = guard(() => { const [p, i, d] = b.dataset.mv.split(":"), l = get(p), a = +i, z = a + +d; if (z < 0 || z >= l.length) return; [l[a], l[z]] = [l[z], l[a]]; dirty = true; draw(); })));
    $$("[data-clear]").forEach((b) => (b.onclick = guard(() => { set(b.dataset.clear, ""); dirty = true; draw(); })));
    $$("[data-up]").forEach((inp) => (inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      try { collect(); } catch (e) { return flash(e.message, "err"); }
      flash("Subiendo foto…");
      try {
        const { blob, ext, type: mt } = await resizeImage(f), path = `${type}/${sel}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const up = await sb.storage.from("pwe-public").upload(path, blob, { contentType: mt, upsert: false });
        if (up.error) throw up.error;
        set(inp.dataset.up, publicUrl(path)); dirty = true; draw(); flash("Foto lista. Acordate de guardar los cambios.");
      } catch (e) { flash(errText(e), "err"); }
    }));
    $$("[data-upa]").forEach((inp) => (inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      if (f.size > 20 * 1024 * 1024) return flash("El audio pesa más de 20 MB. Probá con un MP3 más liviano.", "err");
      try { collect(); } catch (e) { return flash(e.message, "err"); }
      flash("Subiendo audio…");
      const ext = (f.name.split(".").pop() || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp3", path = `${type}/audio/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const up = await sb.storage.from("pwe-public").upload(path, f, { contentType: f.type || "audio/mpeg", upsert: false });
      if (up.error) return flash(errText(up.error), "err");
      set(inp.dataset.upa, publicUrl(path)); dirty = true; draw(); flash("Audio listo. Acordate de guardar los cambios.");
    }));
    if ($("#ct-pkgs")) { bindPkgs($("#ct-pkgs"), () => (dirty = true)); $("#ct-addpk").onclick = () => { $("#ct-pkgs").insertAdjacentHTML("beforeend", pkgCard(newCustom(), { instruments: INSTRUMENTS, group: "ctrec" })); dirty = true; }; }
    $$(".ct-ed input, .ct-ed textarea").forEach((el) => el.addEventListener("input", () => (dirty = true)));
    $("#ct-reset").onclick = () => { c[sel] = defaultContent(type)[sel]; dirty = true; draw(); flash("Restauré los textos de fábrica de esta sección. Guardá para aplicarlo."); };
    $("#ct-save").onclick = async (e) => {
      try { collect(); } catch (err) { return flash(err.message, "err"); }
      const b = e.currentTarget; b.disabled = true;
      const { error } = await sb.from("pwe_content").upsert({ event_type: type, data: c }, { onConflict: "event_type" });
      b.disabled = false;
      if (error) return flash(errText(error), "err");
      dirty = false; flash("Guardado. Las propuestas ya muestran el contenido nuevo.");
    };
  }
  let leaveArmed = null;
  function confirmLeave(btn) { if (leaveArmed === btn) return true; leaveArmed = btn; flash("Tenés cambios sin guardar. Tocá de nuevo para salir sin guardar.", "err"); return false; }
  draw();
}
