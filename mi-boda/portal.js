// Portal de parejas: Mi boda
import { sb, $, $$, esc, paras, QUESTIONS, PACKAGES, STATUS, fmtDate, daysUntil, errText, signedUrl, renderLogin } from "./pwe-core.js?v=8";
import { renderSoundtrack, loadSoundtrack, soundtrackProgress, MOMENT_STATUS, playerOf } from "./soundtrack.js?v=10";
const isTeam = (w) => w?.violinist === "equipo";

const app = $("#app");
const INVITE_KEY = "pwe_invite";
const state = { user: null, wedding: null, members: [], tasks: [], answers: {}, qstatus: null, letter: "", cover: null, me: null };

// 1) Guardar el token de invitación antes de cualquier redirección de login.
const qs = new URLSearchParams(location.search);
if (qs.get("invitacion")) {
  try { localStorage.setItem(INVITE_KEY, qs.get("invitacion")); } catch (e) {}
  history.replaceState(null, "", location.pathname + location.hash);
}

boot().catch((e) => fatal(errText(e)));
sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") location.reload(); });
window.addEventListener("hashchange", () => state.wedding && route());

async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) {
    const hasInvite = !!safeGet(INVITE_KEY);
    if (!hasInvite) return renderVipLanding();
    return renderLogin(app, {
      title: hasInvite ? "Y así comienza nuestra historia." : "Novias VIP",
      lead: hasInvite
        ? "Ceci los invitó a su espacio privado. Ingresá con el mismo correo en el que recibiste la invitación."
        : "El espacio privado de las parejas de El Violín de Ceci: su banda sonora, su journey y todo lo que vamos a crear juntos. El acceso lo habilita Ceci.",
      redirect: location.origin + location.pathname,
      adminLink: "./admin/",
    });
  }
  state.user = session.user;
  state.isAdmin = !!(await sb.rpc("pwe_is_admin")).data;
  const tok = safeGet(INVITE_KEY);
  let inviteError = "";
  if (tok) {
    const { error } = await sb.rpc("pwe_accept_invitation", { token: tok });
    if (!error || /ya fue usada|otro correo/.test(error.message)) safeDel(INVITE_KEY);
    if (error) inviteError = errText(error);
  }
  // Acceso con Google: si Ceci habilitó este correo, queda asociado a su boda.
  const claim = await sb.rpc("pwe_claim_access");
  if (claim.error && !inviteError) inviteError = errText(claim.error);
  const { data: weddings, error } = await sb.from("pwe_weddings").select("*").order("wedding_at");
  if (error) return fatal(errText(error));
  if (!weddings.length) return noAccess(inviteError);
  state.wedding = weddings[0];
  await loadAll();
  const me = state.members.find((m) => m.user_id === state.user.id);
  state.me = me;
  if (me && !me.welcome_seen_at) location.hash = "#bienvenida";
  route();
}

async function loadAll() {
  const w = state.wedding.id;
  const [m, t, q, s, l] = await Promise.all([
    sb.from("pwe_members").select("*").eq("wedding_id", w),
    sb.from("pwe_tasks").select("*").eq("wedding_id", w).order("sort"),
    sb.from("pwe_questionnaire").select("*").eq("wedding_id", w),
    sb.from("pwe_questionnaire_status").select("*").eq("wedding_id", w).maybeSingle(),
    sb.from("pwe_settings").select("value").eq("key", "welcome_letter").maybeSingle(),
  ]);
  const err = [m, t, q, s, l].find((r) => r.error);
  if (err) throw err.error;
  state.members = m.data; state.tasks = t.data; state.qstatus = s.data;
  state.answers = Object.fromEntries(q.data.map((a) => [a.question_id, a]));
  state.letter = state.wedding.welcome_letter || l.data?.value || "";
  try { state.moments = (await loadSoundtrack(w)).moments; } catch (e) { state.moments = []; }
  try { const p = await sb.from("pwe_payments").select("amount,paid_on,concept").eq("wedding_id", w).order("paid_on"); state.payments = p.error ? [] : p.data; } catch (e) { state.payments = []; }
  if (state.cover === null) state.cover = (await signedUrl(state.wedding.cover_path)) || "";
}

const NAV = [
  ["bienvenida", "Carta de bienvenida"], ["inicio", "Inicio"], ["historia", "Nuestra historia"], ["banda-sonora", "Nuestra banda sonora"], ["journey", "Nuestro journey"], ["ficha", "Ficha para la planner"],
];

function shell(active, html) {
  const w = state.wedding;
  app.innerHTML = `
  <div class="shell">
    <aside class="side">
      <a class="brand" href="../">El Violín de Ceci</a>
      <div class="status">${esc(STATUS[w.status] || w.status)}</div>
      <nav aria-label="Secciones">
        ${NAV.map(([k, t]) => `<a href="#${k}" class="${k === active ? "on" : ""}" ${k === active ? 'aria-current="page"' : ""}>${t}</a>`).join("")}
        <a href="../blog/" target="_blank" rel="noopener">Wedding Journal ↗</a>
        ${state.isAdmin ? `<a href="./admin/" class="admin-link">Panel de Ceci →</a>` : ""}
      </nav>
      <div class="foot"><div>${esc(state.user.email)}</div><button class="link" id="out">Cerrar sesión</button></div>
    </aside>
    <main class="main" id="main">
      <div class="topbar"><button class="link" id="out2">Cerrar sesión</button></div>
      ${html}
    </main>
  </div>`;
  for (const id of ["out", "out2"]) { const b = $("#" + id); if (b) b.onclick = () => sb.auth.signOut(); }
}

function route() {
  const r = (location.hash || "#inicio").slice(1);
  ({ historia: viewQuestionnaire, "banda-sonora": viewSoundtrack, journey: viewJourney, ficha: viewFicha, bienvenida: viewWelcome }[r] || viewHome)();
  window.scrollTo(0, 0);
}

// ---------- Progreso
function progress() {
  const ap = state.tasks.filter((t) => t.applicable);
  const done = ap.filter((t) => t.status === "done").length;
  return { done, total: ap.length, pct: ap.length ? Math.round((done / ap.length) * 100) : 0 };
}

function taskItem(t) {
  const mine = t.assignee === "couple";
  const done = t.status === "done";
  return `<li>
    <span class="chk ${done ? "done" : ""} ${mine ? "" : "ceci"}" aria-hidden="true">${done ? "✓" : mine ? "" : "C"}</span>
    <div class="t"><b>${esc(t.title)}</b><small>${esc(t.milestone)}${t.due_at ? " · hasta el " + fmtDate(t.due_at, state.wedding.time_zone) : ""} · ${mine ? "Les toca a ustedes" : "La gestiona Ceci"}</small></div>
    <span class="tag ${done ? "done" : ""}">${done ? "Listo" : "Pendiente"}</span>
  </li>`;
}

function bindTasks() {} // el journey lo marca Ceci desde su panel

function alertMsg(t) {
  const m = $("#main"); if (!m) return;
  const p = document.createElement("p"); p.className = "msg err"; p.setAttribute("role", "alert"); p.textContent = t;
  m.prepend(p); setTimeout(() => p.remove(), 6000);
}

// ---------- Vistas
function viewHome() {
  const w = state.wedding, p = progress(), d = daysUntil(w.wedding_at, w.time_zone);
  const count = d > 1 ? `${d} días para su para siempre` : d === 1 ? "Mañana es el gran día" : d === 0 ? "Hoy es el gran día" : "Ya son parte de nuestra historia";
  const pending = state.tasks.filter((t) => t.applicable && t.status !== "done");
  const next = [...pending.filter((t) => t.assignee === "couple"), ...pending.filter((t) => t.assignee !== "couple")].slice(0, 4);
  const answered = Object.values(state.answers).filter((a) => a.answer.trim()).length;
  const qText = state.qstatus?.submitted_at ? "Enviado a Ceci el " + fmtDate(state.qstatus.submitted_at, w.time_zone)
    : `${answered} de 8 respuestas`;
  shell("inicio", `
    <section class="hero" style="${state.cover ? `background-image:url('${esc(state.cover)}')` : ""}">
      <div class="hero-in">
        <p class="eyebrow" style="color:var(--gold-light)">${isTeam(w) ? "Mi boda · Orpheo" : "Novios VIP · Mi boda"}</p>
        <h1>${esc(w.partner1)} &amp; ${esc(w.partner2)}</h1>
        <div class="meta">${fmtDate(w.wedding_at, w.time_zone)}${w.venue ? " · " + esc(w.venue) : ""}${w.city ? ", " + esc(w.city) : ""}</div>
        <div class="count" aria-live="polite">${count}</div>
        <div class="pills">${isTeam(w) ? `<span class="pill">Música en vivo: ${esc(playerOf(w))} · Orpheo</span>` : `<span class="pill">✦ Novios VIP · con Ceci</span>`}<span class="pill">${esc(w.package_name || PACKAGES[w.package] || w.package)}</span><span class="pill">${esc(STATUS[w.status] || w.status)}</span></div>
      </div>
    </section>
    <a class="card letter-teaser" href="#bienvenida">
      <div><p class="eyebrow">Carta de bienvenida</p>
      <h2>Y así comienza nuestra historia.</h2>
      <p class="muted">${esc((state.letter || "").split(/\n\s*\n/)[0].slice(0, 170))}${(state.letter || "").length > 170 ? "…" : ""}</p></div>
      <span class="btn ghost">${isTeam(w) ? "Leer la carta de bienvenida" : "Leer la carta de Ceci"}</span>
    </a>
    ${isTeam(w) ? "" : `<section class="card gift-card"><img src="img/guia-completa-portada.jpg" alt="Portada de la guía" width="440" height="621" loading="lazy">
      <div><p class="eyebrow">Regalo Novios VIP</p><h2>Nos comprometimos, ¿y ahora qué?</h2>
      <p class="muted">La guía completa de Ceci para organizar su boda paso a paso, de regalo por ser Novios VIP.</p>
      <p style="margin:14px 0 0"><button class="btn" type="button" id="gift-dl">Descargar mi guía</button></p><p class="muted" id="gift-msg" style="margin:8px 0 0"></p></div></section>`}
    ${isTeam(w) ? `<section class="card who-plays"><p class="eyebrow">Quién toca en su boda</p>
      <h2>${esc(playerOf(w))}</h2>
      <p class="muted" style="margin:0">Violinista de Orpheo, una marca de El Violín de Ceci. Van a armar su banda sonora con el mismo método y acompañamiento que usa Ceci en sus bodas: canciones por momento, protocolo de cada entrada y una ficha lista para su wedding planner.</p></section>` : ""}
    <div class="grid g2">
      <section class="card">
        <h2>Our Wedding Journey</h2>
        <p class="muted" style="margin:0">${p.done} de ${p.total} pasos completados · ${p.pct}%</p>
        <div class="bar" role="progressbar" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p.pct}%"></i></div>
        <h3>Próximas tareas</h3>
        ${next.length ? `<ul class="tasks">${next.map(taskItem).join("")}</ul>` : `<p class="muted">No hay tareas pendientes. ✨</p>`}
        <p style="margin:16px 0 0"><a href="#journey">Ver el journey completo →</a></p>
      </section>
      <div class="grid" style="align-content:start">
        <section class="card">
          <p class="eyebrow">Before the First Note</p>
          <h2>Nuestra historia</h2>
          <p class="muted">Ocho preguntas para que Ceci conozca su historia antes de diseñar su banda sonora.</p>
          <p style="margin:0 0 16px"><b>${esc(qText)}</b></p>
          <a class="btn" href="#historia">${state.qstatus?.submitted_at ? "Ver nuestras respuestas" : answered ? "Continuar" : "Empezar"}</a>
        </section>
        <section class="card">
          <p class="eyebrow">Nuestra banda sonora</p>
          <h2>El repertorio de su boda</h2>
          ${(() => { const sp = soundtrackProgress(state.moments || []); return sp.total ? `<p class="muted" style="margin:0">${sp.ok} de ${sp.total} momentos aprobados</p><div class="bar"><i style="width:${sp.pct}%"></i></div>` : `<p class="muted">Propongan las canciones para cada momento de su boda.</p>`; })()}
          <a class="btn" href="#banda-sonora">Elegir canciones</a>
        </section>
        ${w.total_fee != null ? (() => {
          const pays = state.payments || [], paid = pays.reduce((a, x) => a + Number(x.amount), 0), total = Number(w.total_fee), due = Math.max(total - paid, 0);
          const pct = total ? Math.min(100, Math.round(paid / total * 100)) : 0;
          const d = (x) => new Intl.DateTimeFormat("es-PY", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(x + "T12:00:00Z"));
          return `<section class="card fees-card">
          <p class="eyebrow">Honorarios</p>
          <h2>${esc(w.package_name || PACKAGES[w.package])}</h2>
          <dl class="fees-dl"><dt>Total</dt><dd>${money(total, w.currency)}</dd><dt>Ya pagaron</dt><dd>${money(paid, w.currency)}</dd>
          <dt class="due">${due ? "Saldo pendiente" : "Saldo"}</dt><dd class="due">${due ? money(due, w.currency) : "Pagado en su totalidad ✓"}</dd></dl>
          <div class="bar" style="margin-top:14px"><i style="width:${pct}%"></i></div>
          <p class="muted" style="margin:8px 0 0">${pct}% pagado${due && w.balance_due_on ? ` · saldo hasta el ${d(w.balance_due_on)}` : ""}</p>
          ${pays.length ? `<details class="pay-list"><summary>Ver pagos (${pays.length})</summary><ul>${pays.map((x) => `<li><span>${d(x.paid_on)} · ${esc(x.concept)}</span><b>${money(x.amount, w.currency)}</b></li>`).join("")}</ul></details>` : ""}
        </section>`; })() : ""}
        <section class="card">
          <p class="eyebrow">Wedding planner</p>
          <h2>${w.planner_name ? esc(w.planner_name) : "¿Tienen wedding planner?"}</h2>
          <p class="muted">${w.planner_name ? "Compartile la ficha musical de la boda para coordinar entradas y tiempos." : "Cargá sus datos y compartile la ficha musical de la boda con un toque."}</p>
          <a class="btn ghost" href="#ficha">${w.planner_name ? "Enviar la ficha" : "Cargar wedding planner"}</a>
        </section>
        <section class="card">
          <h2>Wedding Journal</h2>
          <p class="muted">Guías de Ceci para diseñar la música y organizar su boda.</p>
          <a class="btn ghost" href="../blog/" target="_blank" rel="noopener">Abrir el Journal ↗</a>
        </section>
      </div>
    </div>`);
  bindTasks();
  const gift = $("#gift-dl");
  if (gift) gift.onclick = async () => {
    gift.disabled = true; gift.textContent = "Preparando…"; const msg = $("#gift-msg");
    try {
      const { data: { session } } = await sb.auth.getSession();
      const r = await fetch("https://tu-boda-organizada.vercel.app/api/vip-guide", { headers: { Authorization: "Bearer " + session.access_token } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) throw new Error(j.error || "No pudimos preparar la guía.");
      location.href = j.url; msg.textContent = "¡Listo! La descarga empieza en un momento.";
      try { window.gtag && window.gtag("event", "vip_guia_descarga"); } catch (e) {}
    } catch (e) { msg.textContent = e.message; }
    gift.disabled = false; gift.textContent = "Descargar mi guía";
  };
}

function viewJourney() {
  const w = state.wedding, p = progress();
  const groups = [];
  for (const t of state.tasks.filter((t) => t.applicable)) {
    let g = groups.find((x) => x.m === t.milestone);
    if (!g) groups.push((g = { m: t.milestone, items: [] }));
    g.items.push(t);
  }
  shell("journey", `
    <div class="head"><div><p class="eyebrow">Our Wedding Journey</p><h1>De la reserva al gran día</h1></div></div>
    <section class="card" style="margin-bottom:22px">
      <p style="margin:0"><b>${p.pct}% completado</b> · ${p.done} de ${p.total} pasos. Ceci marca cada paso a medida que se completa; el avance se calcula con los pasos que aplican a su boda, no con el tiempo que pasa.</p>
      <div class="bar"><i style="width:${p.pct}%"></i></div>
    </section>
    <ol class="journey">
      ${groups.map((g) => {
        const done = g.items.every((t) => t.status === "done");
        return `<li class="${done ? "done" : ""}"><h3>${esc(g.m)}</h3>
          <div class="when">${g.items[0].due_at ? "Hasta el " + fmtDate(g.items[0].due_at, w.time_zone) : ""}</div>
          <ul class="tasks">${g.items.map(taskItem).join("")}</ul></li>`;
      }).join("")}
    </ol>`);
  bindTasks();
}

function viewSoundtrack() {
  shell("banda-sonora", `<div class="head"><div><p class="eyebrow">Nuestra banda sonora</p><h1>La música de cada momento</h1></div></div><div id="st"><p class="loading">Cargando…</p></div>`);
  renderSoundtrack($("#st"), { wedding: state.wedding, isAdmin: false, userId: state.user.id, members: state.members, timeZone: state.wedding.time_zone,
    onChange: async () => { try { state.moments = (await loadSoundtrack(state.wedding.id)).moments; } catch (e) {} } });
}


// ---------- Ficha para la wedding planner (sin honorarios)
async function viewFicha() {
  const w = state.wedding;
  shell("ficha", `<div class="head"><div><p class="eyebrow">Ficha musical de la boda</p><h1>Para su wedding planner</h1></div></div><div id="fi"><p class="loading">Cargando…</p></div>`);
  let st = { moments: [], songs: [] };
  try { st = await loadSoundtrack(w.id); } catch (e) {}
  const when = fmtDate(w.wedding_at, w.time_zone, true);
  const momentLines = st.moments.map((m) => {
    const songs = st.songs.filter((x) => x.moment_id === m.id);
    const chosen = songs.filter((x) => x.is_choice);
    const list = (chosen.length ? chosen : songs).map((x) => x.title + (x.artist ? " · " + x.artist : ""));
    return { m, list, chosen: chosen.length > 0 };
  });
  const text = [
    `Ficha musical · ${w.partner1} & ${w.partner2}`,
    `Fecha: ${when}`,
    w.venue || w.city ? `Lugar: ${[w.venue, w.city].filter(Boolean).join(", ")}` : "",
    `Música en vivo: ${isTeam(w) ? "Orpheo (una marca de El Violín de Ceci) · " + playerOf(w) : "El Violín de Ceci (Cecilia Lezcano)"} · ${w.package_name || ""} · WhatsApp +595 985 689454`,
    "",
    "Momentos musicales:",
    ...momentLines.map(({ m, list, chosen }) => `• ${m.label} (${MOMENT_STATUS[m.status]}): ${list.length ? list.join(" / ") + (chosen ? "" : " (propuestas)") : "a definir"}${m.ceci_note ? " — Nota de Ceci: " + m.ceci_note : ""}`),
    "",
    `Importante para el protocolo: el celebrante o juez necesita micrófono, y cada entrada cambia de tema cuando la persona llega a su lugar. Coordinar las señales de entrada con ${playerOf(w)}.`,
  ].filter((l) => l !== null).join("\n");
  const phone = (w.planner_phone || "").replace(/[^\d]/g, "");
  $("#fi").innerHTML = `
    <section class="card no-print" style="margin-bottom:20px">
      <h2>Datos de la wedding planner</h2>
      <form id="pf"><div class="row3 planner"><label class="f"><span>Nombre</span><input type="text" name="name" maxlength="120" value="${esc(w.planner_name)}"></label>
        <label class="f"><span>WhatsApp</span><input type="text" name="phone" maxlength="40" inputmode="tel" placeholder="+595…" value="${esc(w.planner_phone)}"></label>
        <label class="f"><span>Correo</span><input type="email" name="email" maxlength="160" value="${esc(w.planner_email)}"></label></div>
        <button class="btn sm ghost" type="submit">Guardar</button> <span class="save-state" id="pfs"></span></form>
      <div class="share">
        <a class="btn" id="sh-wa" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(text)}">Enviar por WhatsApp</a>
        <a class="btn ghost" id="sh-mail" href="mailto:${encodeURIComponent(w.planner_email || "")}?subject=${encodeURIComponent(`Ficha musical · ${w.partner1} & ${w.partner2}`)}&body=${encodeURIComponent(text)}">Enviar por correo</a>
        <button class="btn ghost" id="sh-pdf" type="button">Descargar PDF</button>
      </div>
      <p class="muted" style="margin:10px 0 0">La ficha no incluye honorarios ni datos de pago.</p>
    </section>
    <article class="card ficha">
      <p class="eyebrow">El Violín de Ceci · Ficha musical</p>
      <h2>${esc(w.partner1)} &amp; ${esc(w.partner2)}</h2>
      <dl class="ficha-dl">
        <dt>Fecha</dt><dd>${esc(when)}</dd>
        ${w.venue || w.city ? `<dt>Lugar</dt><dd>${esc([w.venue, w.city].filter(Boolean).join(", "))}</dd>` : ""}
        <dt>Música en vivo</dt><dd>${isTeam(w) ? esc(playerOf(w)) + " · Orpheo" : "Cecilia Lezcano"} · ${esc(w.package_name || "")} · +595 985 689454</dd>
        ${w.planner_name ? `<dt>Wedding planner</dt><dd>${esc(w.planner_name)}${w.planner_phone ? " · " + esc(w.planner_phone) : ""}</dd>` : ""}
      </dl>
      <h3>Momentos musicales</h3>
      ${momentLines.length ? `<table class="table ficha-table"><thead><tr><th>Momento</th><th>Música</th><th>Estado</th></tr></thead><tbody>
        ${momentLines.map(({ m, list, chosen }) => `<tr><td><b>${esc(m.label)}</b>${m.ceci_note ? `<br><small class="muted">Nota de Ceci: ${esc(m.ceci_note)}</small>` : ""}</td>
          <td>${list.length ? list.map(esc).join("<br>") + (chosen ? "" : `<br><small class="muted">Propuestas, a confirmar</small>`) : `<span class="muted">A definir</span>`}</td><td>${MOMENT_STATUS[m.status]}</td></tr>`).join("")}
      </tbody></table>` : `<p class="muted">Todavía no hay momentos cargados.</p>`}
      <h3>Para el protocolo</h3>
      <ul class="ficha-tips"><li>El celebrante, juez o jueza necesita micrófono.</li><li>Cada entrada tiene su tema: ${esc(playerOf(w))} cambia al siguiente cuando la persona llega a su lugar.</li><li>Coordinar con ${esc(playerOf(w))} quién da la señal de cada entrada.</li></ul>
    </article>`;
  $("#pf").onsubmit = async (e) => {
    e.preventDefault(); const f = e.target; const st2 = $("#pfs");
    const em = f.email.value.trim();
    if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { st2.className = "save-state err"; st2.textContent = "Revisá el correo."; return; }
    st2.className = "save-state"; st2.textContent = "Guardando…";
    const { error } = await sb.rpc("pwe_set_planner", { wid: w.id, p_name: f.name.value, p_phone: f.phone.value, p_email: em });
    if (error) { st2.className = "save-state err"; st2.textContent = errText(error); return; }
    const { data } = await sb.from("pwe_weddings").select("*").eq("id", w.id).single();
    if (data) state.wedding = data;
    viewFicha();
  };
  $("#sh-pdf").onclick = () => window.print();
  ["sh-wa", "sh-mail", "sh-pdf"].forEach((id) => $("#" + id)?.addEventListener("click", () => { try { window.gtag && window.gtag("event", "vip_ficha_share", { via: id }); } catch (x) {} }));
}

function viewWelcome() {
  const w = state.wedding;
  shell("bienvenida", `
    <article class="letter">
      <p class="eyebrow" style="text-align:center">Welcome Experience</p>
      <h1>Y así comienza nuestra historia.</h1>
      <p><b>${esc(w.partner1)} y ${esc(w.partner2)}:</b></p>
      ${paras(state.letter)}
      <p class="sign">${isTeam(w) ? `Con cariño, ${esc(playerOf(w))} · Orpheo` : "Con cariño, Ceci."}</p>
      <div class="actions"><button class="btn" id="go">Comenzar nuestro journey</button></div>
    </article>`);
  $("#go").onclick = async () => {
    await sb.rpc("pwe_mark_welcome_seen", { wid: w.id });
    location.hash = "#historia";
  };
}

// ---------- Cuestionario
let qIndex = 0;
function viewQuestionnaire() {
  const w = state.wedding, sent = !!state.qstatus?.submitted_at;
  if (sent) {
    shell("historia", `
      <div class="head"><div><p class="eyebrow">Before the First Note</p><h1>Nuestra historia</h1></div></div>
      <p class="msg ok">Enviado a Ceci el ${fmtDate(state.qstatus.submitted_at, w.time_zone, true)}. Si quieren cambiar algo, pídanle a Ceci que lo reabra.</p>
      <section class="card"><dl class="q-review">${QUESTIONS.map((q, i) => `<dt>${i + 1}. ${esc(q)}</dt><dd>${esc(state.answers[i + 1]?.answer || "")}</dd>`).join("")}</dl></section>`);
    return;
  }
  if (qIndex === QUESTIONS.length) return viewQReview();
  const i = qIndex, a = state.answers[i + 1];
  const who = a?.updated_by ? state.members.find((m) => m.user_id === a.updated_by)?.email : "";
  shell("historia", `
    <div class="head"><div><p class="eyebrow">Before the First Note</p><h1>Nuestra historia</h1></div></div>
    <section class="card">
      <p class="muted" style="margin:0">Pregunta ${i + 1} de ${QUESTIONS.length}. Lo que escriban se guarda solo, y pueden seguir desde otro dispositivo.</p>
      <div class="q-steps" role="tablist">${QUESTIONS.map((_, k) => `<button role="tab" aria-label="Pregunta ${k + 1}" class="${k === i ? "on" : ""} ${state.answers[k + 1]?.answer?.trim() ? "has" : ""}" data-q="${k}">${k + 1}</button>`).join("")}
        <button role="tab" aria-label="Revisar y enviar" data-q="${QUESTIONS.length}" title="Revisar y enviar">✓</button></div>
      <label for="ans"><h2 class="q-title">${esc(QUESTIONS[i])}</h2></label>
      <textarea id="ans" maxlength="4000" rows="7" placeholder="Cuéntennos…">${esc(a?.answer || "")}</textarea>
      <div class="q-nav">
        <span class="save-state" id="ss" aria-live="polite">${a ? "Guardado" + (who ? " · última edición: " + esc(who) : "") : ""}</span>
        <span>${i > 0 ? `<button class="btn ghost" id="prev">Anterior</button> ` : ""}<button class="btn" id="next">${i === QUESTIONS.length - 1 ? "Revisar y enviar" : "Continuar"}</button></span>
      </div>
    </section>`);
  const ta = $("#ans"); let timer, dirty = false, inflight = null;
  const doSave = async () => {
    dirty = false;
    $("#ss").className = "save-state"; $("#ss").textContent = "Guardando…";
    const { data, error } = await sb.from("pwe_questionnaire")
      .upsert({ wedding_id: w.id, question_id: i + 1, answer: ta.value }, { onConflict: "wedding_id,question_id" }).select().single();
    if (error) { dirty = true; $("#ss").className = "save-state err"; $("#ss").textContent = "No se pudo guardar: " + errText(error); return false; }
    state.answers[i + 1] = data; $("#ss").textContent = "Guardado como borrador";
    return true;
  };
  // Encadena los guardados: nunca se avanza sin esperar el guardado en curso.
  const save = async () => {
    if (inflight) await inflight;
    if (!dirty) return true;
    inflight = doSave();
    try { return await inflight; } finally { inflight = null; }
  };
  ta.oninput = () => { dirty = true; $("#ss").textContent = "Escribiendo…"; clearTimeout(timer); timer = setTimeout(save, 900); };
  ta.onblur = save;
  const go = async (n) => { clearTimeout(timer); if (await save()) { qIndex = n; viewQuestionnaire(); } };
  $("#next").onclick = () => go(i + 1);
  if ($("#prev")) $("#prev").onclick = () => go(i - 1);
  $$("[data-q]").forEach((b) => (b.onclick = () => go(+b.dataset.q)));
  ta.focus();
}

function viewQReview() {
  const w = state.wedding;
  const missing = QUESTIONS.filter((_, i) => !state.answers[i + 1]?.answer?.trim()).length;
  shell("historia", `
    <div class="head"><div><p class="eyebrow">Before the First Note</p><h1>Revisar y enviar</h1></div></div>
    <section class="card">
      <dl class="q-review">${QUESTIONS.map((q, i) => {
        const v = state.answers[i + 1]?.answer?.trim();
        return `<dt>${i + 1}. ${esc(q)} <button class="link" data-q="${i}">Editar</button></dt>${v ? `<dd>${esc(v)}</dd>` : `<dd class="empty">Falta responder</dd>`}`;
      }).join("")}</dl>
      <div id="qmsg" role="alert"></div>
      <div class="q-nav"><span class="muted">${missing ? (missing > 1 ? `Faltan ${missing} respuestas.` : "Falta 1 respuesta.") : "Todo listo para enviarle a Ceci."}</span>
        <button class="btn" id="send" ${missing ? "disabled" : ""}>Enviar a Ceci</button></div>
    </section>`);
  $$("[data-q]").forEach((b) => (b.onclick = () => { qIndex = +b.dataset.q; viewQuestionnaire(); }));
  $("#send").onclick = async (ev) => {
    ev.target.disabled = true;
    const { error } = await sb.rpc("pwe_submit_questionnaire", { wid: w.id });
    if (error) { $("#qmsg").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`; ev.target.disabled = false; return; }
    await loadAll(); qIndex = 0; viewQuestionnaire();
  };
}


// ---------- Landing Novias VIP: lo que vive una pareja de Ceci (y por qué conviene reservar)
const BOOK_URL = "../booking/?utm_source=novias_vip&utm_medium=web&utm_campaign=fomo";
const WA_URL = "https://wa.me/595985689454?text=" + encodeURIComponent("¡Hola Ceci! Vi Novias VIP y quiero consultar disponibilidad para mi boda.");
function track(name, extra = {}) { try { window.gtag && window.gtag("event", name, extra); } catch (e) {} }

function renderVipLanding({ notEnabledEmail = "", inviteError = "" } = {}) {
  const lock = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
  app.innerHTML = `
  <div class="vip">
    <header class="vip-top"><a class="brand" href="../">El Violín de Ceci</a><a class="link-plain" href="../">← Volver a la web</a></header>
    <section class="vip-hero">
      <div class="vip-hero-art" role="img" aria-label="Novios bajo el velo, a punto de besarse, el día de su boda"><a class="photo-credit" href="https://www.instagram.com/javiverafotografia/" target="_blank" rel="noopener">Foto: @javiverafotografia</a></div>
      <div class="vip-hero-copy">
        <p class="eyebrow">Novias VIP · Private Wedding Experience</p>
        <h1>Así se vive una boda con Ceci, desde el primer día.</h1>
        <p class="lead">Un espacio privado solo para las parejas que reservaron su fecha: su banda sonora diseñada a medida, el protocolo de cada entrada, su journey paso a paso y una carta de Ceci esperándolas.</p>
        ${notEnabledEmail ? `<p class="msg" role="status">Ingresaste como <b>${esc(notEnabledEmail)}</b>. Este espacio se habilita al reservar: si ya reservaste, pedile a Ceci que active tu acceso.</p>` : ""}
        ${inviteError ? `<p class="msg err" role="alert">${esc(inviteError)}</p>` : ""}
        <div class="vip-ctas">
          <a class="btn" href="${BOOK_URL}" data-track="vip_cta_reservar">Quiero ser Novia VIP</a>
          <a class="btn ghost" href="${WA_URL}" target="_blank" rel="noopener" data-track="vip_cta_whatsapp">Consultar por WhatsApp</a>
        </div>
        <p class="vip-scarcity">Ceci toca en una sola boda por día y Novios VIP es exclusivo de las bodas con ella: cuando su fecha se reserva, deja de estar disponible.</p>
        <div class="vip-login">
          ${notEnabledEmail
            ? `<button class="btn ghost sm" id="vip-out">Ingresar con otra cuenta</button>`
            : `<p class="muted" style="margin:0 0 10px">¿Ya reservaste con Ceci?</p>
               <button class="btn google" type="button" id="g-login">
                 <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>
                 Ingresar con Google</button>
               <button class="link" type="button" id="email-login" style="margin-left:12px">Ingresar con otro correo</button>`}
          <div id="auth-msg" role="alert"></div>
        </div>
      </div>
    </section>

    <section class="vip-inside">
      <p class="eyebrow">Adentro de Novias VIP</p>
      <h2>Lo que las parejas de Ceci tienen y vos todavía no</h2>
      <div class="vip-grid">
        <article class="vip-card">
          <span class="vip-lock">${lock} Exclusivo</span>
          <h3>Su banda sonora, momento por momento</h3>
          <div class="vip-mock blur-soft">
            <div class="mock-row"><b>Entrada de la novia</b><span class="mock-pill ok">Aprobado</span></div>
            <div class="mock-line">A Thousand Years · versión violín <span class="mock-pill">Elegida</span></div>
            <div class="mock-line">Canon in D · Propuesta de Ceci</div>
            <div class="mock-note">“Para la iglesia sugiero entrar con Canon y…”</div>
          </div>
          <p>Proponen sus canciones, Ceci sugiere alternativas según la ceremonia y aprueba la versión final.</p>
        </article>
        <article class="vip-card">
          <span class="vip-lock">${lock} Exclusivo</span>
          <h3>El protocolo de cada entrada</h3>
          <div class="vip-mock blur-soft">
            <div class="mock-line">✦ Caminá lento: es tu momento</div>
            <div class="mock-line">✦ Al llegar al altar, cambia el tema</div>
            <div class="mock-line">✦ Micrófono para el celebrante</div>
            <div class="mock-line">✦ Distancias entre cada entrada…</div>
          </div>
          <p>La guía de Ceci para que padres, padrinos, damas y la novia entren en el tiempo justo, sin nervios.</p>
        </article>
        <article class="vip-card">
          <span class="vip-lock">${lock} Exclusivo</span>
          <h3>Su journey hasta el gran día</h3>
          <div class="vip-mock blur-soft">
            <div class="mock-row"><b>Our Wedding Journey</b><span>68%</span></div>
            <div class="mock-bar"><i style="width:68%"></i></div>
            <div class="mock-line">✓ Reserva confirmada</div><div class="mock-line">✓ Cuestionario enviado</div><div class="mock-line">○ Coordinación técnica</div>
          </div>
          <p>Cada paso, de la reserva a la boda, con Ceci marcando el avance y la cuenta regresiva.</p>
        </article>
        <article class="vip-card">
          <span class="vip-lock">${lock} Exclusivo</span>
          <h3>Una carta de Ceci para ustedes</h3>
          <div class="vip-mock letter-mock blur-strong">
            <p>Hay fechas que, incluso antes de llegar, ya tienen su propia magia. La de ustedes es una de ellas…</p>
          </div>
          <p>“Y así comienza nuestra historia”: la bienvenida personal que reciben al confirmar su fecha.</p>
        </article>
        <article class="vip-card">
          <span class="vip-lock">${lock} Regalo</span>
          <h3>La guía completa, de regalo</h3>
          <div class="vip-mock gift-mock"><img src="img/guia-completa-portada.jpg" alt="Portada de la guía Nos comprometimos, ¿y ahora qué?" loading="lazy" width="440" height="621"></div>
          <p>“Nos comprometimos, ¿y ahora qué?”: la guía de Ceci para organizar la boda paso a paso, incluida para las parejas Novios VIP.</p>
        </article>
      </div>
    </section>

    <section class="vip-proof">
      <div class="vip-stats"><div><b>+200</b><span>bodas</span></div><div><b>22</b><span>años de violín</span></div><div><b>1</b><span>boda por día</span></div></div>
      <blockquote>“Desde la primera reunión entendimos que Ceci no solo tocaba el violín. Diseñó la experiencia completa.”<cite>Sofía &amp; Martín</cite></blockquote>
      <blockquote>“El momento de la entrada fue simplemente inolvidable. Se sintió elegante, íntimo y profundamente nuestro.”<cite>Mariana &amp; Felipe</cite></blockquote>
    </section>

    <section class="vip-final">
      <h2>Tu lugar en Novias VIP empieza con tu fecha.</h2>
      <p>Consultá si tu día está libre y recibí una propuesta a medida.</p>
      <div class="vip-ctas center"><a class="btn" href="${BOOK_URL}" data-track="vip_cta_reservar_final">Consultar disponibilidad</a>
        <a class="btn ghost" href="${WA_URL}" target="_blank" rel="noopener" data-track="vip_cta_whatsapp_final">Escribir a Ceci</a></div>
      <p class="team-link"><a href="./admin/">Acceso para Ceci y su equipo →</a></p>
    </section>
  </div>`;
  track("vip_landing_view", { logged_in: !!notEnabledEmail });
  $$("[data-track]").forEach((a) => a.addEventListener("click", () => track("vip_cta_click", { cta: a.dataset.track })));
  const msg = (t) => ($("#auth-msg").innerHTML = t ? `<p class="msg err">${esc(t)}</p>` : "");
  const g = $("#g-login");
  if (g) g.onclick = async () => {
    g.disabled = true; msg(""); track("vip_login_google");
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: "select_account" } } });
    if (error) { g.disabled = false; msg(errText(error)); }
  };
  const em = $("#email-login");
  if (em) em.onclick = () => renderLogin(app, { title: "Novias VIP", lead: "Ingresá con el correo que le diste a Ceci.", redirect: location.origin + location.pathname, adminLink: "./admin/" });
  const out = $("#vip-out");
  if (out) out.onclick = () => sb.auth.signOut();
}

// ---------- Estados especiales
function noAccess(inviteError) {
  if (state.isAdmin) { location.replace("./admin/"); return; }
  renderVipLanding({ notEnabledEmail: state.user.email, inviteError });
}
function money(n, cur) { return new Intl.NumberFormat("es-PY", { style: "currency", currency: cur || "PYG", maximumFractionDigits: cur === "PYG" ? 0 : 2 }).format(n); }
function fatal(t) { app.innerHTML = `<p class="loading" role="alert">${esc(t)}<br><br><button class="btn" onclick="location.reload()">Reintentar</button></p>`; }
function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function safeDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
