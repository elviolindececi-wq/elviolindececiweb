// Nuestra banda sonora: módulo compartido por el portal de parejas y el panel de Ceci.
import { sb, $, $$, esc, errText, fmtShort } from "./pwe-core.js?v=5";

export const MOMENT_STATUS = { pending: "Pendiente", proposed: "Propuesto", review: "En revisión", approved: "Aprobado" };

export async function loadSoundtrack(weddingId) {
  const [m, s, c] = await Promise.all([
    sb.from("pwe_moments").select("*").eq("wedding_id", weddingId).order("sort"),
    sb.from("pwe_songs").select("*").eq("wedding_id", weddingId).order("created_at"),
    sb.from("pwe_comments").select("*").eq("wedding_id", weddingId).order("created_at"),
  ]);
  const err = [m, s, c].find((r) => r.error);
  if (err) throw err.error;
  return { moments: m.data, songs: s.data, comments: c.data };
}

export function soundtrackProgress(moments) {
  const base = moments.filter((x) => !x.optional);
  const ok = base.filter((x) => x.status === "approved").length;
  return { ok, total: base.length, pct: base.length ? Math.round((ok / base.length) * 100) : 0 };
}

const safeLink = (u) => (/^https?:\/\//i.test(u || "") ? u : "");

// el: contenedor · ctx: { wedding, isAdmin, userId, members, timeZone }
export async function renderSoundtrack(el, ctx) {
  let data;
  try { data = await loadSoundtrack(ctx.wedding.id); } catch (e) { el.innerHTML = `<p class="msg err">${esc(errText(e))}</p>`; return; }
  const who = (uid, byAdmin) => byAdmin ? "Ceci" : (uid === ctx.userId ? "Vos" : (ctx.members?.find((m) => m.user_id === uid)?.email?.split("@")[0] || "La pareja"));
  const p = soundtrackProgress(data.moments);
  const tz = ctx.timeZone;

  const songHtml = (s, m) => {
    const mine = !s.by_admin && s.proposed_by === ctx.userId;
    const canEdit = ctx.isAdmin || (mine && m.status !== "approved");
    const link = safeLink(s.link);
    return `<li class="song ${s.is_choice ? "chosen" : ""}" data-song="${s.id}">
      <div class="song-main">
        <b>${esc(s.title)}</b>${s.artist ? ` <span class="muted">· ${esc(s.artist)}</span>` : ""}
        ${s.is_choice ? `<span class="chip ok">Elegida</span>` : ""}${s.by_admin ? `<span class="chip">Propuesta de Ceci</span>` : ""}
        ${s.note ? `<small>${esc(s.note)}</small>` : ""}
        <small class="muted">${esc(who(s.proposed_by, s.by_admin))} · ${fmtShort(s.created_at, tz)}${link ? ` · <a href="${esc(link)}" target="_blank" rel="noopener nofollow">Escuchar ↗</a>` : ""}</small>
      </div>
      <div class="song-act">
        ${ctx.isAdmin ? `<button class="link" data-act="choose" data-v="${s.is_choice ? 0 : 1}">${s.is_choice ? "Quitar elegida" : "Elegir"}</button>` : ""}
        ${canEdit ? `<button class="link" data-act="edit">Editar</button><button class="link danger-link" data-act="del">Quitar</button>` : ""}
      </div></li>`;
  };
  const songForm = (s = {}) => `<form class="song-form" ${s.id ? `data-edit="${s.id}"` : ""}>
      <div class="row2"><label class="f"><span>Canción</span><input type="text" name="title" required maxlength="160" value="${esc(s.title)}"></label>
      <label class="f"><span>Artista o película</span><input type="text" name="artist" maxlength="120" value="${esc(s.artist)}"></label></div>
      <label class="f"><span>Link de referencia (YouTube, Spotify…)</span><input type="url" name="link" maxlength="500" placeholder="https://" value="${esc(s.link)}"></label>
      <label class="f"><span>Nota</span><input type="text" name="note" maxlength="500" placeholder="Ej.: queremos la versión instrumental" value="${esc(s.note)}"></label>
      <p class="form-act"><button class="btn sm" type="submit">${s.id ? "Guardar" : "Sumar canción"}</button> <button class="link" type="button" data-cancel>Cancelar</button></p>
      <div class="form-msg" role="alert"></div></form>`;

  el.innerHTML = `
    <section class="card" style="margin-bottom:22px">
      <p style="margin:0"><b>${p.ok} de ${p.total} momentos aprobados</b>${p.total ? ` · ${p.pct}%` : ""}</p>
      <div class="bar"><i style="width:${p.pct}%"></i></div>
      <p class="muted" style="margin:0">${ctx.isAdmin
        ? "Podés proponer alternativas, editar cualquier canción, marcar la elegida, dejar observaciones y aprobar cada momento."
        : "Propongan las canciones que sueñan para cada momento, con un link de referencia si lo tienen. Ceci las revisa, sugiere alternativas según la ceremonia y aprueba la versión final."}</p>
      ${ctx.isAdmin ? `<div class="st-admin"><button class="btn sm ghost" id="gen-moments">Agregar momentos según servicios contratados</button>
        <form id="opt-form" class="inline-form"><input type="text" name="label" maxlength="80" placeholder="Momento opcional (ej.: Cocktail)" required aria-label="Nombre del momento opcional"><button class="btn sm" type="submit">Agregar opcional</button></form></div>` : ""}
    </section>
    ${data.moments.length ? data.moments.map((m) => {
      const songs = data.songs.filter((s) => s.moment_id === m.id);
      const comments = data.comments.filter((c) => c.moment_id === m.id);
      const locked = m.status === "approved" && !ctx.isAdmin;
      return `<article class="card moment st-${m.status}" data-moment="${m.id}">
        <header class="moment-head"><div><h3>${esc(m.label)}</h3>${m.optional ? `<span class="chip">Propuesta opcional · no incluida en el contrato</span>` : ""}</div>
          <span class="mstatus ${m.status}">${MOMENT_STATUS[m.status]}</span></header>
        ${ctx.isAdmin
          ? `<details class="note-box" ${m.ceci_note ? "open" : ""}><summary>${m.ceci_note ? "Observación para la pareja" : "+ Agregar observación para la pareja"}</summary><form class="note-form"><label class="sr" for="n-${m.id}">Observación de Ceci</label><textarea id="n-${m.id}" name="ceci_note" rows="2" maxlength="2000" style="min-height:60px">${esc(m.ceci_note || "")}</textarea><button class="btn sm ghost" type="submit">Guardar observación</button> <span class="save-state"></span></form></details>`
          : m.ceci_note ? `<div class="ceci-note"><span class="eyebrow">Observación de Ceci</span><p>${esc(m.ceci_note)}</p></div>` : ""}
        ${songs.length ? `<ul class="songs">${songs.map((s) => songHtml(s, m)).join("")}</ul>` : `<p class="muted">${locked ? "" : "Todavía no hay canciones para este momento."}</p>`}
        ${locked ? "" : `<div class="add-wrap"><button class="link" data-add>+ Sumar canción</button></div>`}
        <details class="comments" ${comments.length ? "open" : ""}><summary>Comentarios${comments.length ? ` (${comments.length})` : ""}</summary>
          ${comments.map((c) => `<div class="cmt ${c.by_admin ? "admin" : ""}"><b>${esc(who(c.author, c.by_admin))}</b> <span class="muted">${fmtShort(c.created_at, tz)}</span><p>${esc(c.body)}</p></div>`).join("")}
          <form class="cmt-form"><label class="sr" for="c-${m.id}">Comentario</label><input id="c-${m.id}" type="text" name="body" maxlength="1000" required placeholder="Escribí un comentario…"><button class="btn sm ghost" type="submit">Enviar</button></form>
        </details>
        <footer class="moment-foot">
          ${ctx.isAdmin
            ? `<label class="sr" for="s-${m.id}">Estado</label><select id="s-${m.id}" data-status>${Object.entries(MOMENT_STATUS).map(([k, v]) => `<option value="${k}" ${m.status === k ? "selected" : ""}>${v}</option>`).join("")}</select>
               ${m.status !== "approved" ? `<button class="btn sm" data-approve>Aprobar</button>` : `<span class="muted">Aprobado el ${fmtShort(m.approved_at, tz)}</span>`}
               ${m.optional ? `<button class="link danger-link" data-del-moment>Quitar momento</button>` : ""}`
            : m.status === "proposed" ? `<button class="btn sm" data-review>Pedir revisión a Ceci</button>`
            : m.status === "review" ? `<span class="muted">Ceci está revisando este momento.</span>`
            : m.status === "approved" ? `<span class="muted">Aprobado por Ceci el ${fmtShort(m.approved_at, tz)}. Pueden seguir comentando.</span>` : ""}
          <span class="moment-msg" role="alert"></span>
        </footer>
      </article>`;
    }).join("") : `<section class="card"><p class="muted" style="margin:0">${ctx.isAdmin ? "Esta boda todavía no tiene momentos. Revisá los servicios contratados en “Datos” y tocá “Agregar momentos según servicios contratados”." : "Ceci está preparando los momentos musicales de su boda. Muy pronto van a poder proponer sus canciones acá."}</p></section>`}`;

  const refresh = () => { renderSoundtrack(el, ctx); ctx.onChange?.(); };
  const momentOf = (node) => data.moments.find((m) => m.id === node.closest("[data-moment]").dataset.moment);
  const fail = (node, e) => { const box = node.closest("[data-moment]")?.querySelector(".moment-msg") || node.querySelector(".form-msg"); if (box) box.innerHTML = `<span class="err-text">${esc(errText(e))}</span>`; };
  const readSong = (f) => { const d = Object.fromEntries(new FormData(f)); return { title: d.title.trim(), artist: d.artist.trim() || null, link: d.link.trim() || null, note: d.note.trim() || null }; };

  const bindForm = (f, wrap, restore) => {
    f.querySelector("[data-cancel]").onclick = restore;
    f.onsubmit = async (e) => {
      e.preventDefault(); const b = e.submitter; b.disabled = true;
      const v = readSong(f);
      if (v.link && !safeLink(v.link)) { b.disabled = false; f.querySelector(".form-msg").innerHTML = `<span class="err-text">El link tiene que empezar con https://</span>`; return; }
      const q = f.dataset.edit ? sb.from("pwe_songs").update(v).eq("id", f.dataset.edit) : sb.from("pwe_songs").insert({ ...v, moment_id: momentOf(f).id });
      const { error } = await q;
      b.disabled = false;
      if (error) { f.querySelector(".form-msg").innerHTML = `<span class="err-text">${esc(errText(error))}</span>`; return; }
      refresh();
    };
    f.querySelector("input").focus();
  };

  $$("[data-add]", el).forEach((b) => (b.onclick = () => {
    const wrap = b.closest(".add-wrap"); const prev = wrap.innerHTML;
    wrap.innerHTML = songForm();
    bindForm(wrap.querySelector("form"), wrap, () => { wrap.innerHTML = prev; renderSoundtrack(el, ctx); });
  }));
  $$("[data-song]", el).forEach((li) => {
    const s = data.songs.find((x) => x.id === li.dataset.song);
    li.querySelectorAll("[data-act]").forEach((b) => (b.onclick = async () => {
      const act = b.dataset.act;
      if (act === "edit") { const prev = li.innerHTML; li.innerHTML = songForm(s); bindForm(li.querySelector("form"), li, () => { li.innerHTML = prev; renderSoundtrack(el, ctx); }); return; }
      if (act === "del") {
        if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "¿Quitar?"; setTimeout(() => { delete b.dataset.armed; b.textContent = "Quitar"; }, 3000); return; }
        const { error } = await sb.from("pwe_songs").delete().eq("id", s.id); if (error) return fail(b, error); return refresh();
      }
      if (act === "choose") { const { error } = await sb.from("pwe_songs").update({ is_choice: b.dataset.v === "1" }).eq("id", s.id); if (error) return fail(b, error); refresh(); }
    }));
  });
  $$(".cmt-form", el).forEach((f) => (f.onsubmit = async (e) => {
    e.preventDefault(); const body = f.body.value.trim(); if (!body) return;
    const b = e.submitter; b.disabled = true;
    const { error } = await sb.from("pwe_comments").insert({ moment_id: momentOf(f).id, body });
    b.disabled = false; if (error) return fail(f, error); refresh();
  }));
  $$("[data-review]", el).forEach((b) => (b.onclick = async () => {
    b.disabled = true; const { error } = await sb.rpc("pwe_set_moment_status", { moment: momentOf(b).id, new_status: "review" });
    if (error) { b.disabled = false; return fail(b, error); } refresh();
  }));
  if (ctx.isAdmin) {
    $$("[data-approve]", el).forEach((b) => (b.onclick = async () => {
      b.disabled = true; const { error } = await sb.rpc("pwe_set_moment_status", { moment: momentOf(b).id, new_status: "approved" });
      if (error) { b.disabled = false; return fail(b, error); } refresh();
    }));
    $$("[data-status]", el).forEach((s) => (s.onchange = async () => {
      const { error } = await sb.rpc("pwe_set_moment_status", { moment: momentOf(s).id, new_status: s.value });
      if (error) return fail(s, error); refresh();
    }));
    $$(".note-form", el).forEach((f) => (f.onsubmit = async (e) => {
      e.preventDefault(); const st = f.querySelector(".save-state"); st.textContent = "Guardando…";
      const { error } = await sb.from("pwe_moments").update({ ceci_note: f.ceci_note.value.trim() || null }).eq("id", momentOf(f).id);
      st.textContent = error ? "No se pudo guardar: " + errText(error) : "Guardada";
    }));
    $$("[data-del-moment]", el).forEach((b) => (b.onclick = async () => {
      if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "¿Quitar momento y sus canciones?"; setTimeout(() => { delete b.dataset.armed; b.textContent = "Quitar momento"; }, 3000); return; }
      const { error } = await sb.from("pwe_moments").delete().eq("id", momentOf(b).id); if (error) return fail(b, error); refresh();
    }));
    const gen = $("#gen-moments", el);
    if (gen) gen.onclick = async () => {
      gen.disabled = true; const { data: n, error } = await sb.rpc("pwe_generate_moments", { wid: ctx.wedding.id });
      gen.disabled = false; if (error) return (gen.insertAdjacentHTML("afterend", `<span class="err-text">${esc(errText(error))}</span>`));
      if (!n) gen.insertAdjacentHTML("afterend", `<span class="muted"> Ya están todos los momentos de los servicios contratados.</span>`); else refresh();
    };
    const opt = $("#opt-form", el);
    if (opt) opt.onsubmit = async (e) => {
      e.preventDefault(); const label = opt.label.value.trim(); if (!label) return;
      const key = "opt_" + label.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "_").slice(0, 40) + "_" + Date.now().toString(36);
      const sort = Math.max(0, ...data.moments.map((m) => m.sort)) + 10;
      const { error } = await sb.from("pwe_moments").insert({ wedding_id: ctx.wedding.id, key, label, optional: true, sort });
      if (error) return opt.insertAdjacentHTML("beforeend", `<span class="err-text">${esc(errText(error))}</span>`);
      refresh();
    };
  }
}
