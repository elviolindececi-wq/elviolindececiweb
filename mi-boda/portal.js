// Portal de parejas: Mi boda
import { sb, $, $$, esc, paras, QUESTIONS, PACKAGES, STATUS, fmtDate, daysUntil, errText, signedUrl, renderLogin } from "./pwe-core.js?v=5";
import { renderSoundtrack, loadSoundtrack, soundtrackProgress } from "./soundtrack.js?v=5";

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
  if (state.cover === null) state.cover = (await signedUrl(state.wedding.cover_path)) || "";
}

const NAV = [
  ["inicio", "Inicio"], ["historia", "Nuestra historia"], ["banda-sonora", "Nuestra banda sonora"], ["journey", "Nuestro journey"], ["bienvenida", "Carta de bienvenida"],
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
  ({ historia: viewQuestionnaire, "banda-sonora": viewSoundtrack, journey: viewJourney, bienvenida: viewWelcome }[r] || viewHome)();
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
    ${mine ? `<button class="chk ${done ? "done" : ""}" data-task="${t.id}" data-done="${done ? 1 : 0}"
      aria-label="${done ? "Marcar como pendiente" : "Marcar como hecha"}: ${esc(t.title)}">${done ? "✓" : ""}</button>`
      : `<span class="chk ceci ${done ? "done" : ""}" title="La marca Ceci" aria-label="${done ? "Hecha por Ceci" : "La marca Ceci"}">${done ? "✓" : "C"}</span>`}
    <div class="t"><b>${esc(t.title)}</b><small>${esc(t.milestone)}${t.due_at ? " · hasta el " + fmtDate(t.due_at, state.wedding.time_zone) : ""} · ${mine ? "Les toca a ustedes" : "La gestiona Ceci"}</small></div>
    <span class="tag ${done ? "done" : ""}">${done ? "Listo" : "Pendiente"}</span>
  </li>`;
}

function bindTasks() {
  $$("button.chk[data-task]").forEach((b) => (b.onclick = async () => {
    if (b.dataset.busy) return;
    b.dataset.busy = 1;
    const done = b.dataset.done !== "1";
    b.classList.toggle("done", done); b.textContent = done ? "✓" : ""; b.dataset.done = done ? "1" : "0";
    const { error } = await sb.rpc("pwe_set_task_done", { task: b.dataset.task, done });
    delete b.dataset.busy;
    if (error) {
      b.classList.toggle("done", !done); b.textContent = !done ? "✓" : ""; b.dataset.done = !done ? "1" : "0";
      b.closest("li").querySelector(".t").insertAdjacentHTML("beforeend", `<small class="task-err" role="alert" style="color:var(--err)">No se pudo guardar: ${esc(errText(error))}</small>`);
      return;
    }
    await loadAll(); route();
  }));
}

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
        <p class="eyebrow" style="color:var(--gold-light)">Mi boda</p>
        <h1>${esc(w.partner1)} &amp; ${esc(w.partner2)}</h1>
        <div class="meta">${fmtDate(w.wedding_at, w.time_zone)}${w.venue ? " · " + esc(w.venue) : ""}${w.city ? ", " + esc(w.city) : ""}</div>
        <div class="count" aria-live="polite">${count}</div>
        <div class="pills"><span class="pill">${esc(PACKAGES[w.package] || w.package)}</span><span class="pill">${esc(STATUS[w.status] || w.status)}</span></div>
      </div>
    </section>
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
        <section class="card">
          <h2>Carta de bienvenida</h2>
          <p class="muted">La carta de Ceci para ustedes, para leerla cuando quieran.</p>
          <a class="btn ghost" href="#bienvenida">Leer la carta</a>
        </section>
        <section class="card">
          <h2>Wedding Journal</h2>
          <p class="muted">Guías de Ceci para diseñar la música y organizar su boda.</p>
          <a class="btn ghost" href="../blog/" target="_blank" rel="noopener">Abrir el Journal ↗</a>
        </section>
      </div>
    </div>`);
  bindTasks();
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
      <p style="margin:0"><b>${p.pct}% completado</b> · ${p.done} de ${p.total} pasos. El avance se calcula con los pasos que aplican a su boda, no con el tiempo que pasa.</p>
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

function viewWelcome() {
  const w = state.wedding;
  shell("bienvenida", `
    <article class="letter">
      <p class="eyebrow" style="text-align:center">Welcome Experience</p>
      <h1>Y así comienza nuestra historia.</h1>
      <p><b>${esc(w.partner1)} y ${esc(w.partner2)}:</b></p>
      ${paras(state.letter)}
      <p class="sign">Con cariño, Ceci.</p>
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

// ---------- Estados especiales
function noAccess(inviteError) {
  if (state.isAdmin) { location.replace("./admin/"); return; }
  app.innerHTML = `<div class="auth"><div class="auth-art"><p>From the first note to forever.</p></div><div class="auth-box">
    <a class="brand" href="../">El Violín de Ceci</a><p class="eyebrow">Novias VIP</p><h1>Tu acceso todavía no está habilitado</h1>
    ${inviteError ? `<p class="msg err" role="alert">${esc(inviteError)}</p>` : ""}
    <p class="lead">Ingresaste como <b>${esc(state.user.email)}</b>. Novias VIP es el espacio privado de las parejas que reservaron con Ceci: ella habilita el acceso con tu Gmail. Si ya reservaste, escribile para que lo active; si entraste con otra cuenta, cambiá de cuenta.</p>
    <p style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="https://wa.me/595985689454?text=${encodeURIComponent(`¡Hola Ceci! Quiero entrar a Novias VIP. Mi Gmail es ${state.user.email}`)}" target="_blank" rel="noopener">Pedirle acceso a Ceci</a>
    <button class="btn ghost" id="out">Usar otra cuenta</button></p>
    <p class="muted">¿Todavía no reservaste? <a href="../booking/">Consultá disponibilidad para tu fecha</a>.</p></div></div>`;
  $("#out").onclick = () => sb.auth.signOut();
}
function fatal(t) { app.innerHTML = `<p class="loading" role="alert">${esc(t)}<br><br><button class="btn" onclick="location.reload()">Reintentar</button></p>`; }
function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function safeDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
