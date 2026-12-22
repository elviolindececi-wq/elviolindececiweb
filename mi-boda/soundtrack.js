// Nuestra banda sonora: módulo compartido por el portal de parejas y el panel de Ceci.
import { sb, $, $$, esc, errText, fmtShort, SERVICES } from "./pwe-core.js?v=11";
import { loadLibrary, groupsFor, findInLibrary, playBtn, bindPlayers, norm } from "./library.js?v=5";


// Sugerencias de Ceci para el protocolo musical de cada momento.
export const PROTOCOL_GENERAL = [
  "Caminen lento, a un ritmo pausado: la música acompaña, no apura. Si sienten que van rápido, respiren y bajen la velocidad.",
  "Dense permiso de sentir la emoción y de mirar a su gente. Esos segundos son los que después quedan en las fotos y en el recuerdo.",
  "Cada entrada tiene su tema. Cuando la persona o el grupo llega a su lugar, {V} pasa al siguiente con una transición suave.",
  "Que el celebrante, el juez o la jueza tengan micrófono: así todos escuchan, y {V} sabe exactamente cuándo entrar con la música.",
  "Elijan a alguien de confianza (planner, madrina o coordinador del lugar) que dé la señal de cada entrada.",
  "Si pueden, hagan un ensayo corto con los que entran: orden, distancias y dónde se ubica cada uno.",
];
export const PROTOCOL_TIPS = {
  previa: ["La música de previa empieza 20 a 30 minutos antes, mientras llegan y se ubican los invitados.", "Es ideal para canciones que los representan, en versiones suaves."],
  entrada_padres: ["Entran de a dos, dejando unos metros entre pareja y pareja.", "La música sigue hasta que la última pareja se ubica en su lugar."],
  entrada_padrinos: ["Caminen tranquilos y sonrían: abren el camino para lo que viene.", "Dejen 4 o 5 metros entre cada pareja de padrinos."],
  entrada_novio: ["El novio entra a paso tranquilo, en general con su madre o madrina.", "Al llegar al altar, se ubica mirando hacia la entrada: el próximo tema ya es para la novia."],
  entrada_damas: ["Una a una o de a dos, con 4 o 5 metros de distancia entre cada una.", "Ramo a la altura de la cintura y paso lento."],
  entrada_ninos: ["A los niños conviene ensayarles el recorrido y tener a alguien que los espere adelante.", "Si se detienen o se distraen, la música sigue: es parte del encanto."],
  entrada_novia: ["Caminá lento, sin apuro: es tu momento y todos quieren verte.", "Respirá, mirá a tu pareja y dejate emocionar.", "Cuando llegás al altar y el novio te recibe, {V} cambia al siguiente tema.", "Acordá antes con quien te acompaña el ritmo del paso y de qué lado vas."],
  ceremonia_religiosa: ["Coordinamos con el sacerdote o pastor los momentos con música: lecturas, comunión, firmas y salida.", "Que el celebrante tenga micrófono, para que la música entre en el momento justo."],
  ceremonia_civil: ["Que el juez o la jueza tenga micrófono: así todos escuchan y la música entra en el momento justo.", "Los momentos con música suelen ser la entrada, las firmas de los testigos y la salida."],
  salida_novios: ["Apenas los declaran casados, arranca la canción de salida.", "Salgan sonrientes y sin apuro: frénense unos segundos para las fotos."],
  cocktail: ["Música de ambiente para conversar: temas conocidos en versiones instrumentales.", "Si quieren un momento especial durante el cóctel, avísenle a Ceci."],
  cena: ["Volumen bajo y repertorio tranquilo para acompañar la comida y los brindis."],
  primer_baile: ["Si no quieren bailar la canción completa, {V} puede tocar una versión de 2 a 3 minutos.", "Avisen si van a hacer una coreografía, para respetar los tiempos."],
  aleluya: ["Suena después de las lecturas, justo antes del Evangelio: {V} empieza cuando el sacerdote se prepara para leerlo.", "Hallelujah es la que eligen la mayoría de las parejas; también puede ser un Aleluya litúrgico."],
  comunion: ["Acompaña la fila de la comunión: {V} toca hasta que la última persona vuelve a su lugar.", "El Ave María es el clásico de este momento."],
  momento_wow: ["Cuéntenle a Ceci la sorpresa con tiempo, para coordinar luces, sonido y el momento exacto."],
};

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
// Quién toca: Ceci (Novios de Ceci) o la violinista del equipo asignada.
export const playerOf = (w) => (w?.violinist === "equipo" ? (w.violinist_name || "la violinista") : "Ceci");
export async function renderSoundtrack(el, ctx) {
  const V = (t) => t.replaceAll("{V}", playerOf(ctx.wedding));
  let data;
  try { data = await loadSoundtrack(ctx.wedding.id); } catch (e) { el.innerHTML = `<p class="msg err">${esc(errText(e))}</p>`; return; }
  const who = (uid, byAdmin) => byAdmin ? "Ceci" : (uid === ctx.userId ? "Vos" : (ctx.members?.find((m) => m.user_id === uid)?.email?.split("@")[0] || "La pareja"));
  const p = soundtrackProgress(data.moments);
  let lib = []; try { lib = await loadLibrary(); } catch (e) { lib = []; }
  const ADV = ctx.wedding.protocol_advice ?? null;
  const tz = ctx.timeZone;

  const songHtml = (s, m) => {
    const mine = !s.by_admin && s.proposed_by === ctx.userId;
    const canEdit = ctx.isAdmin || (mine && m.status !== "approved");
    const link = safeLink(s.link);
    const hit = findInLibrary(lib, s.title);
    return `<li class="song ${s.is_choice ? "chosen" : ""}" data-song="${s.id}">
      <div class="song-main">${hit ? playBtn(hit.audio_url, s.title) : ""}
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

  const suggHtml = (m, songs) => {
    const g = groupsFor(m.key); if (!g.length) return "";
    const taken = new Set(songs.map((s) => norm(s.title)));
    const list = lib.filter((x) => x.moments.some((k) => g.includes(k)) && !taken.has(norm(x.title)))
      .sort((a, b) => (b.recommended - a.recommended) || (!!b.audio_url - !!a.audio_url) || (a.sort - b.sort));
    if (!list.length) return "";
    const li = (x) => `<li>${x.audio_url ? playBtn(x.audio_url, x.title) : `<span class="lib-play off" aria-hidden="true"></span>`}<span class="lib-name"><b>${x.recommended ? "★ " : ""}${esc(x.title)}</b>${x.artist ? ` <span class="muted">· ${esc(x.artist)}</span>` : ""}</span><button class="btn sm ghost" type="button" data-pick="${x.id}">${ctx.isAdmin ? "Proponer" : "Elegir"}</button></li>`;
    const first = list.slice(0, 5), rest = list.slice(5);
    return `<div class="lib-sugg"><p class="lib-t">Del repertorio de Ceci${list.some((x) => x.audio_url) ? " · escúchenlas en violín" : ""}</p><ul>${first.map(li).join("")}</ul>
      ${rest.length ? `<details><summary>Ver ${rest.length} más</summary><ul>${rest.map(li).join("")}</ul></details>` : ""}</div>`;
  };

  el.innerHTML = `
    <section class="card" style="margin-bottom:22px">
      ${ctx.isAdmin ? `<p style="margin:0"><b>${p.ok} de ${p.total} momentos aprobados</b>${p.total ? ` · ${p.pct}%` : ""}</p>
      <div class="bar"><i style="width:${p.pct}%"></i></div>
      <p class="muted" style="margin:0">Podés proponer alternativas, editar cualquier canción, marcar la elegida, dejar observaciones y aprobar cada momento.</p>
      <p class="muted" style="margin:8px 0 0">Asesoramiento de protocolo: <b>${ADV === true ? "lo quieren" : ADV === false ? "no lo necesitan" : "todavía no eligieron"}</b>.</p>
      <details class="protocol"><summary>Recomendaciones de protocolo para las entradas</summary><ul>${PROTOCOL_GENERAL.map((t) => `<li>${esc(V(t))}</li>`).join("")}</ul></details>`
      : `<p style="margin:0">${p.total ? `<b>${p.ok} de ${p.total} momentos confirmados por Ceci.</b> ` : ""}Propongan las canciones que sueñan para cada momento, con un link de referencia si lo tienen. Ceci las revisa, les sugiere alternativas y confirma la versión final.</p>
      ${ADV === true ? `<div class="advice on"><p class="advice-t">Asesoramiento de Ceci para las entradas</p><ul>${PROTOCOL_GENERAL.map((t) => `<li>${esc(V(t))}</li>`).join("")}</ul>
        <p class="muted" style="margin:8px 0 0">En cada momento van a ver los consejos de Ceci. <button class="link" type="button" data-adv="0">Ya no lo necesitamos</button></p></div>`
      : ADV === false ? `<p class="muted" style="margin:12px 0 0">¿Cambiaron de idea? <button class="link" type="button" data-adv="1">Quiero que Ceci me asesore con las entradas</button></p>`
      : `<div class="advice"><p class="advice-t">¿Quieren que Ceci los asesore con el protocolo de las entradas?</p>
        <p class="muted" style="margin:4px 0 12px">Cómo caminar, cuándo cambia la música, quién da la señal de cada entrada. Es opcional.</p>
        <p style="margin:0;display:flex;gap:10px;flex-wrap:wrap"><button class="btn sm" type="button" data-adv="1">Sí, quiero su asesoramiento</button><button class="btn sm ghost" type="button" data-adv="0">No, gracias</button></p></div>`}`}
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
        ${PROTOCOL_TIPS[m.key] && (ctx.isAdmin || ADV === true) ? `<details class="tips"><summary>Sugerencias para este momento</summary><ul>${PROTOCOL_TIPS[m.key].map((t) => `<li>${esc(V(t))}</li>`).join("")}</ul></details>` : ""}
        ${songs.length ? `<ul class="songs">${songs.map((s) => songHtml(s, m)).join("")}</ul>` : `<p class="muted">${locked ? "" : "Todavía no hay canciones para este momento."}</p>`}
        ${locked ? "" : `<div class="add-wrap"><button class="link" data-add>+ Sumar canción</button></div>`}
        ${locked ? "" : suggHtml(m, songs)}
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

  // Agrandar el paquete: momentos no contratados → WhatsApp a Ceci
  const missing = Object.entries(SERVICES).filter(([k]) => !(ctx.wedding.services || []).includes(k));
  if (!ctx.isAdmin && missing.length) {
    el.insertAdjacentHTML("beforeend", `<section class="card upsell">
      <p class="eyebrow">¿Quieren más música?</p>
      <h3>Agranden su paquete</h3>
      <p class="muted">Su paquete incluye solo los momentos de arriba. Marquen qué más les gustaría sumar y Ceci les cuenta opciones y disponibilidad.</p>
      <form id="upsell-form"><div class="checks">${missing.map(([k, v]) => `<label><input type="checkbox" name="extra" value="${esc(v)}"> ${esc(v)}</label>`).join("")}</div>
      <p style="margin:16px 0 0"><button class="btn" type="submit">Escribir a Ceci por WhatsApp</button></p></form></section>`);
    $("#upsell-form", el).onsubmit = (e) => {
      e.preventDefault();
      const extras = new FormData(e.target).getAll("extra");
      const w = ctx.wedding;
      const txt = `¡Hola Ceci! Somos ${w.partner1} y ${w.partner2} (${w.violinist === "equipo" ? "boda Orpheo con " + playerOf(w) : "Novios de Ceci"}). Nos gustaría agrandar nuestro paquete${extras.length ? " para sumar: " + extras.join(", ") : ""}. ¿Qué opciones tenemos?`;
      try { window.gtag && window.gtag("event", "vip_upsell_whatsapp", { extras: extras.join("|") }); } catch (x) {}
      window.open("https://wa.me/595985689454?text=" + encodeURIComponent(txt), "_blank", "noopener");
    };
  }

  const refresh = () => { renderSoundtrack(el, ctx); ctx.onChange?.(); };
  bindPlayers(el);
  $$("[data-pick]", el).forEach((b) => (b.onclick = async () => {
    const x = lib.find((y) => y.id === b.dataset.pick), mid = b.closest("[data-moment]").dataset.moment;
    b.disabled = true;
    const { error } = await sb.from("pwe_songs").insert({ moment_id: mid, title: x.title, artist: x.artist || null, link: x.audio_url || null, note: "Del repertorio de Ceci" });
    if (error) { b.disabled = false; b.insertAdjacentHTML("afterend", `<span class="msg err" role="alert">${esc(errText(error))}</span>`); return; }
    refresh();
  }));
  $$("[data-adv]", el).forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    const v = b.dataset.adv === "1";
    const { error } = await sb.rpc("pwe_set_protocol_advice", { wid: ctx.wedding.id, p_value: v });
    if (error) { b.disabled = false; b.insertAdjacentHTML("afterend", `<span class="msg err" role="alert">${esc(errText(error))}</span>`); return; }
    ctx.wedding.protocol_advice = v; refresh();
  }));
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
