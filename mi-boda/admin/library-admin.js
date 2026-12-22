// Panel de Ceci · Catálogo de temas: cada grabación se sube una vez y se usa en Novias VIP (y en las propuestas).
import { sb, $, $$, esc, errText } from "../pwe-core.js?v=8";
import { LIB_MOMENTS, playBtn, bindPlayers } from "../library.js?v=1";

const SB_URL = "https://otpuehfoxrlhjskncebz.supabase.co";
const publicUrl = (path) => `${SB_URL}/storage/v1/object/public/pwe-public/${path}`;
const slug = (s) => String(s || "tema").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "tema";

export async function viewLibrary(shell, flash) {
  shell(`<p class="loading">Cargando catálogo…</p>`);
  const { data, error } = await sb.from("pwe_library").select("*").order("sort").order("title");
  if (error) return shell(`<p class="msg err">${esc(errText(error))}</p>`);
  const filter = sessionStorage.getItem("lib_f") || "";
  const items = data.filter((x) => !filter || x.moments.includes(filter));
  const form = (x = {}) => `<form class="card lib-form" data-id="${x.id || ""}" style="margin:0 0 14px">
    <div class="row2"><label class="f"><span>Tema</span><input name="title" required maxlength="160" value="${esc(x.title || "")}"></label>
    <label class="f"><span>Artista, compositor o película</span><input name="artist" maxlength="120" value="${esc(x.artist || "")}"></label></div>
    <fieldset class="f" style="border:0;padding:0;margin:0 0 12px"><legend style="font-size:.85rem;margin-bottom:6px">Momentos en los que Ceci la sugiere</legend>
      <div style="display:flex;flex-wrap:wrap;gap:8px 16px">${Object.entries(LIB_MOMENTS).map(([k, v]) => `<label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" name="m" value="${k}" ${(x.moments || []).includes(k) ? "checked" : ""}>${esc(v)}</label>`).join("")}</div></fieldset>
    <div class="row2"><label class="f"><span>Audio (MP3 de hasta 20 MB)</span><input type="file" name="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav">
      ${x.audio_url ? `<small class="muted">Ya tiene audio. Subí otro solo si querés reemplazarlo.</small>` : ""}</label>
    <label class="f"><span>Orden</span><input type="number" name="sort" min="0" max="999" value="${x.sort ?? 100}"></label></div>
    <label style="display:inline-flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" name="recommended" ${x.recommended ? "checked" : ""}> Recomendación de Ceci (aparece primero, con ★)</label>
    <p class="form-act"><button class="btn sm" type="submit">${x.id ? "Guardar" : "Sumar al catálogo"}</button> <button class="link" type="button" data-cancel>Cancelar</button></p></form>`;
  shell(`<div class="head"><div><p class="eyebrow">Repertorio de Ceci</p><h1>Catálogo de temas</h1></div><button class="btn" id="lib-new">+ Sumar tema</button></div>
    <p class="muted" style="margin:-6px 0 16px">Cada tema que tenga audio se puede escuchar en “Su música” de Novias VIP. Las parejas ven las sugerencias de cada momento y pueden elegirlas con un toque.</p>
    <div id="lib-add"></div>
    <p style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px">${[["", "Todos"], ...Object.entries(LIB_MOMENTS)].map(([k, v]) => `<button class="chip ${filter === k ? "ok" : ""}" type="button" data-f="${k}" style="cursor:pointer;border:0">${esc(v)}</button>`).join("")}</p>
    <ul class="lib-list" style="list-style:none;margin:0;padding:0">${items.map((x) => `<li class="card" data-li="${x.id}" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:0 0 10px;padding:14px 16px">
      ${x.audio_url ? playBtn(x.audio_url, x.title) : `<span class="chip" title="Sin audio todavía">Sin audio</span>`}
      <div style="flex:1 1 220px;min-width:0"><b>${x.recommended ? "★ " : ""}${esc(x.title)}</b>${x.artist ? ` <span class="muted">· ${esc(x.artist)}</span>` : ""}<br><small class="muted">${x.moments.map((m) => esc(LIB_MOMENTS[m] || m)).join(" · ") || "Sin momento"}</small></div>
      <button class="link" type="button" data-edit="${x.id}">Editar</button><button class="link" type="button" data-del="${x.id}">Quitar</button></li>`).join("") || `<li class="muted">No hay temas para este filtro.</li>`}</ul>`);
  bindPlayers(document);
  $$("[data-f]").forEach((b) => (b.onclick = () => { sessionStorage.setItem("lib_f", b.dataset.f); viewLibrary(shell, flash); }));
  const bind = (f, x) => {
    f.querySelector("[data-cancel]").onclick = () => viewLibrary(shell, flash);
    f.onsubmit = async (e) => {
      e.preventDefault(); const b = e.submitter; b.disabled = true;
      const fd = new FormData(f);
      const row = { title: fd.get("title").trim(), artist: fd.get("artist").trim() || null, moments: fd.getAll("m"), recommended: !!fd.get("recommended"), sort: parseInt(fd.get("sort"), 10) || 100 };
      const file = fd.get("file");
      if (file && file.size) {
        if (file.size > 20 * 1024 * 1024) { b.disabled = false; return flash("El audio pesa más de 20 MB. Probá con un MP3 más liviano.", "err"); }
        flash("Subiendo audio…");
        const ext = (file.name.split(".").pop() || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp3";
        const path = `catalogo/${slug(row.title)}-${Date.now().toString(36)}.${ext}`;
        const up = await sb.storage.from("pwe-public").upload(path, file, { contentType: file.type || "audio/mpeg", upsert: false });
        if (up.error) { b.disabled = false; return flash(errText(up.error), "err"); }
        row.audio_url = publicUrl(path);
      }
      const q = x?.id ? sb.from("pwe_library").update(row).eq("id", x.id) : sb.from("pwe_library").insert(row);
      const { error } = await q;
      if (error) { b.disabled = false; return flash(errText(error), "err"); }
      flash(x?.id ? "Tema actualizado." : "Tema sumado al catálogo."); viewLibrary(shell, flash);
    };
  };
  $("#lib-new").onclick = () => { $("#lib-add").innerHTML = form(); bind($("#lib-add form")); $("#lib-add input").focus(); };
  $$("[data-edit]").forEach((b) => (b.onclick = () => { const x = data.find((y) => y.id === b.dataset.edit); const li = b.closest("li"); li.outerHTML = `<li>${form(x)}</li>`; bind($(`form[data-id="${x.id}"]`), x); }));
  $$("[data-del]").forEach((b) => (b.onclick = async () => {
    if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "¿Quitar del catálogo?"; setTimeout(() => { delete b.dataset.armed; b.textContent = "Quitar"; }, 3500); return; }
    const { error } = await sb.from("pwe_library").delete().eq("id", b.dataset.del);
    if (error) return flash(errText(error), "err");
    flash("Tema quitado del catálogo."); viewLibrary(shell, flash);
  }));
}
