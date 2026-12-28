// Portal de parejas: Novias de Ceci (bodas con Ceci) y Mi boda · Orpheo (bodas del equipo)
import { sb, $, $$, esc, paras, QUESTIONS, PACKAGES, STATUS, fmtDate, fmtShort, daysUntil, errText, signedUrl, renderLogin, calendarLinks } from "./pwe-core.js?v=11";
import { renderSoundtrack, loadSoundtrack, soundtrackProgress, MOMENT_STATUS, playerOf } from "./soundtrack.js?v=17";
const isTeam = (w) => w?.violinist === "equipo";
const CECI_PHONE = "595985689454";
const CECI_PHOTO = "../assets/fotos/cecilia-lezcano-violinista-bodas.webp";
const FOTO = (n) => `../assets/fotos/vip/${n}.webp`;
// Espera elegante: un anillo dorado y frases que acompañan mientras algo carga (solo aparece si tarda).
const nvLoader = (first = "Un momento…") => {
  const w = state.wedding, team = w && isTeam(w);
  const msgs = [first, ...(team ? ["Cada nota de su boda se elige con cuidado.", "Su música, en buenas manos.", "Afinando el violín…"] : ["Ustedes son una de las pocas parejas que Ceci acompaña en 2027.", "Cada nota de su boda se elige a mano.", "Una sola boda por día. Ese día es el suyo."])];
  return `<div class="nv-loader sm" role="status" aria-live="polite"><svg class="nl-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="#E6DCCB" stroke-width="1.5"/><path d="M32 4a28 28 0 0 1 28 28" fill="none" stroke="#B89A6A" stroke-width="1.5" stroke-linecap="round"/></svg><p class="nl-msg">${msgs.map((m) => `<span>${esc(m)}</span>`).join("")}</p></div>`;
};
const hero = (n, pos = "50% 50%") => `<div class="nv-hero"><img src="${FOTO(n)}" alt="" loading="lazy" style="object-position:${pos}"></div>`;
const HINTS = [
  "Con detalles: dónde, cuándo, qué pensaron la primera vez.",
  "La que ponen en el auto, la de su primer viaje, la que los hace mirarse.",
  "Un momento que vuelvan a contar siempre.",
  "Calma, emoción, alegría… no hay respuesta incorrecta.",
  "Algo que sonaba en casa, en los domingos, en los viajes.",
  "Lo que quieren que digan al volver a casa.",
  "Un abuelo, una mamá, alguien que ya no está.",
  "Romántica, épica, divertida, íntima…",
];

const app = $("#app");
const INVITE_KEY = "pwe_invite";
const state = { user: null, wedding: null, members: [], tasks: [], answers: {}, qstatus: null, letter: "", cover: null, me: null, vipNumber: null };

// 1) Guardar el token de invitación antes de cualquier redirección de login.
const qs = new URLSearchParams(location.search);
if (qs.get("invitacion")) {
  try { localStorage.setItem(INVITE_KEY, qs.get("invitacion")); } catch (e) {}
  history.replaceState(null, "", location.pathname + location.hash);
}

// Guías exclusivas del blog: al ingresar, la pareja vuelve directo a la guía que estaba leyendo.
const GUIA_KEY = "pwe_guia";
if (/^[a-z0-9-]{3,90}$/.test(qs.get("guia") || "")) {
  try { localStorage.setItem(GUIA_KEY, qs.get("guia")); } catch (e) {}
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
      title: "Y así comienza nuestra historia.",
      lead: "Ceci los invitó a su espacio privado. Ingresá con el mismo correo en el que recibiste la invitación.",
      redirect: location.origin + location.pathname,
      adminLink: "./admin/",
    });
  }
  state.user = session.user;
  const adminQ = sb.rpc("pwe_is_admin");
  const tok = safeGet(INVITE_KEY);
  let inviteError = "";
  if (tok) {
    const { error } = await sb.rpc("pwe_accept_invitation", { token: tok });
    if (!error || /ya fue usada|otro correo/.test(error.message)) safeDel(INVITE_KEY);
    if (error) inviteError = errText(error);
  }
  // Acceso con Google: si Ceci habilitó este correo, queda asociado a su boda.
  const [claim, adm] = await Promise.all([sb.rpc("pwe_claim_access"), adminQ]);
  state.isAdmin = !!adm.data;
  if (claim.error && !inviteError) inviteError = errText(claim.error);
  const { data: all, error } = await sb.from("pwe_weddings").select("*").order("wedding_at");
  if (error) return fatal(errText(error));
  let weddings = all;
  if (state.isAdmin) {
    // Ceci ve todas las bodas por permisos: acá elige si entra como admin o mira el espacio de una pareja.
    const ver = new URLSearchParams(location.search).get("ver");
    if (ver === "landing") { adminBanner("", "Vista previa · Estás viendo la página de Novias de Ceci como la ve una pareja nueva."); return renderVipLanding(); }
    const own = await sb.from("pwe_members").select("wedding_id").eq("user_id", state.user.id).eq("active", true);
    const mine = (own.data || []).map((x) => x.wedding_id);
    const pick = ver && all.find((x) => x.id === ver);
    if (pick) { weddings = [pick]; adminBanner(`${pick.partner1} y ${pick.partner2}`); }
    else if (mine.length) weddings = all.filter((x) => mine.includes(x.id));
    else return adminChooser(all);
  }
  if (!weddings.length) return noAccess(inviteError);
  state.wedding = weddings[0];
  const guia = safeGet(GUIA_KEY);
  if (guia) { safeDel(GUIA_KEY); location.href = `../blog/${guia}/`; return; }
  await loadAll();
  const me = state.members.find((m) => m.user_id === state.user.id);
  state.me = me;
  if (me && !me.welcome_seen_at) {
    if (isTeam(state.wedding)) { sb.rpc("pwe_mark_welcome_seen", { wid: state.wedding.id }).then(() => {}); state.me.welcome_seen_at = new Date().toISOString(); }
    else location.hash = "#invitacion";
  }
  route();
}

async function loadAll() {
  // Todo en paralelo: antes eran varias consultas una detrás de otra y el portal tardaba varios segundos en abrir.
  const w = state.wedding.id, safe = (p) => Promise.resolve(p).catch((e) => ({ error: e }));
  const [m, t, q, s, l, st, p, c, sg, cv, vn] = await Promise.all([
    sb.from("pwe_members").select("*").eq("wedding_id", w),
    sb.from("pwe_tasks").select("*").eq("wedding_id", w).order("sort"),
    sb.from("pwe_questionnaire").select("*").eq("wedding_id", w),
    sb.from("pwe_questionnaire_status").select("*").eq("wedding_id", w).maybeSingle(),
    sb.from("pwe_settings").select("value").eq("key", "welcome_letter").maybeSingle(),
    safe(loadSoundtrack(w)),
    safe(sb.from("pwe_payments").select("amount,paid_on,concept").eq("wedding_id", w).order("paid_on")),
    safe(sb.from("pwe_contracts").select("*").eq("wedding_id", w).maybeSingle()),
    safe(sb.from("pwe_contract_signatures").select("*")),
    state.cover === null ? safe(signedUrl(state.wedding.cover_path)) : Promise.resolve(state.cover),
    isTeam(state.wedding) ? Promise.resolve({ data: null }) : safe(sb.rpc("pwe_vip_number", { wid: w })),
  ]);
  const err = [m, t, q, s, l].find((r) => r.error);
  if (err) throw err.error;
  state.members = m.data; state.tasks = t.data; state.qstatus = s.data;
  state.answers = Object.fromEntries(q.data.map((a) => [a.question_id, a]));
  state.letter = state.wedding.welcome_letter || l.data?.value || "";
  state.moments = st && !st.error && st.moments ? st.moments : [];
  state.payments = p.error ? [] : p.data || [];
  state.contract = c.error ? null : c.data;
  if (state.contract) state.contract.sigs = Object.fromEntries(((sg.error ? [] : sg.data) || []).filter((x) => x.contract_id === state.contract.id).map((x) => [x.slot, x]));
  if (state.cover === null) state.cover = (cv && !cv.error && typeof cv === "string" ? cv : "") || "";
  state.vipNumber = vn && !vn.error ? vn.data : null;
}

// ---------- Estructura
const names = (w) => `${esc(w.partner1)} &amp; ${esc(w.partner2)}`;
const initials = (w) => [w.partner1, w.partner2].map((x) => String(x || "").trim().charAt(0).toUpperCase() || "·");
const season = (w) => new Intl.DateTimeFormat("es-PY", { year: "numeric", timeZone: w.time_zone || "America/Asuncion" }).format(new Date(w.wedding_at));
const vipTag = (w) => isTeam(w) ? "Mi boda · Orpheo" : state.vipNumber ? `Novia N.º ${String(state.vipNumber).padStart(2, "0")} · Temporada ${season(w)}` : "Novias de Ceci";
const dDay = (x) => new Intl.DateTimeFormat("es-PY", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(String(x).slice(0, 10) + "T12:00:00Z"));
const chev = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M6 3l6 6-6 6" fill="none" stroke="#7A5C34" stroke-width="1.2"/></svg>`;
const back = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M12 3L6 9l6 6" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`;
const play = `<i><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="#F7F2EA"/></svg></i>`;
const cam = (c) => `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 5h2.2l1.2-1.6h4.2L11.3 5h2.2v7.5h-11z" fill="none" stroke="${c}" stroke-width="1.1" stroke-linejoin="round"/><circle cx="8" cy="8.6" r="2.3" fill="none" stroke="${c}" stroke-width="1.1"/></svg>`;
const seal = (w, size = 64, ink = "#2A2420", gold = "#B89A6A") => {
  const [a, b] = initials(w);
  return `<svg width="${size}" height="${size}" viewBox="0 0 148 148" aria-hidden="true"><circle cx="74" cy="74" r="72" fill="none" stroke="${gold}" stroke-width="1.2"/><circle cx="74" cy="74" r="64" fill="none" stroke="${gold}" stroke-width="0.7"/>
    <text x="50" y="92" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-size="52" fill="${ink}">${esc(a)}</text><text x="74" y="84" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-size="22" fill="${gold}">&amp;</text><text x="98" y="92" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-size="52" fill="${ink}">${esc(b)}</text></svg>`;
};
const waCeci = (w) => `https://wa.me/${CECI_PHONE}?text=${encodeURIComponent(isTeam(w) ? `¡Hola! Somos ${w.partner1} y ${w.partner2} (boda con Orpheo). Tenemos una consulta:` : `¡Hola Ceci! Somos ${w.partner1} y ${w.partner2}. `)}`;

function suDia(w) {
  const tz = w.time_zone || "America/Asuncion", dt = new Date(w.wedding_at);
  const f = new Intl.DateTimeFormat("es-PY", { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(dt);
  const h = new Intl.DateTimeFormat("es-PY", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz }).format(dt);
  const where = [w.venue, w.city].filter(Boolean).join(", ");
  const L = calendarLinks(w, { title: `Nuestra boda · ${w.partner1} y ${w.partner2}`, details: `Con la música de ${isTeam(w) ? "Orpheo" : "Ceci"}. Su espacio: ${location.origin}${location.pathname}`, minutes: 240 });
  return `<div class="rl-dia"><p class="nv-eye">Su día</p><b>${esc(f.charAt(0).toUpperCase() + f.slice(1))}, ${esc(h)}</b>${where ? `<small>${esc(where)}</small>` : ""}
    <p class="rl-cal"><a href="${L.google}" target="_blank" rel="noopener" data-ev="vip_agendar_google">Agregar a Google Calendar</a> · <a href="${L.icsUrl}" download="${L.file}" data-ev="vip_agendar_ics">Apple / Outlook</a></p></div>`;
}

// Índice lateral (solo en computadora): el portal se recorre como un tablero.
function sidebar(w) {
  const team = isTeam(w), r = (location.hash || "#inicio").slice(1) || "inicio", d = daysUntil(w.wedding_at, w.time_zone);
  const on = (k) => (k === r || (k === "dia" && r === "ficha") ? ' class="on" aria-current="page"' : "");
  const st = state.contract && Object.keys(state.contract.sigs || {}).length === 2 ? "Aceptado" : state.contract ? "Falta una aceptación" : w.contract_signed_on ? "Firmado" : w.contract_sent_at ? "Pendiente de aceptar" : "En preparación";
  const sp = soundtrackProgress(state.moments || []);
  const items = [
    ["inicio", "Inicio", "Su tablero"],
    ...(team ? [] : [["banda-sonora", "Su música", sp.total ? `${sp.ok} de ${sp.total} momentos listos` : "Elijan sus canciones"], ["historia", "Su historia", state.qstatus?.submitted_at ? "Ceci ya la tiene" : "Cuéntenle quiénes son"]]),
    ["contrato", "Su contrato", st],
    ["dia", "El día y su reserva", "Planner, pagos y ficha"],
    ["biblioteca", team ? "Guías" : "Biblioteca privada", team ? "Protocolo y Wedding Journal" : "Lo que Ceci aprendió"],
  ];
  return `<aside class="nv-side" aria-label="Índice de su espacio">
    <a class="nv-brand" href="#inicio">${team ? "Orpheo" : "Ceci"}</a>
    <p class="sd-tag">${esc(vipTag(w))}</p>
    <nav class="sd-nav">${items.map(([k, t]) => `<a href="#${k}"${on(k)}>${t}</a>`).join("")}</nav>
    <div class="sd-foot">
      ${team ? `<p class="sd-who"><b>Coordinación Orpheo</b><small>Responde en el día</small></p>` : `<div class="sd-ceci"><img src="${CECI_PHOTO}" alt=""><p><b>Ceci Lezcano</b><small>Responde en el día</small></p></div>`}
      <a class="nv-btn block" href="${waCeci(w)}" target="_blank" rel="noopener" data-ev="vip_linea_directa_lateral">Escribirle</a>
      <p>${state.isAdmin ? `<a href="./admin/">Panel de Ceci</a> · ` : ""}<button class="nv-ghost" id="out2" type="button">Salir</button></p></div>
  </aside>`;
}

function page(html, { home = false, title = "", view = "" } = {}) {
  const w = state.wedding;
  document.body.classList.add("nv");
  app.innerHTML = `<div class="nv"><div class="nv-shell">${sidebar(w)}<aside class="nv-rail" aria-label="Su camino">${caminoHtml(" rail")}${suDia(w)}</aside><div class="nv-wrap${home ? " is-home" : ""}${view ? " v-" + view : ""}">
    <header class="nv-top">${home ? `<a class="nv-brand" href="#inicio">${isTeam(w) ? "Orpheo" : "Ceci"}</a>` : `<a class="nv-back" href="#inicio" aria-label="Volver a su espacio">${back}</a>`}
      <span class="nv-tag">${home ? esc(vipTag(w)) : esc(title || `${w.partner1} & ${w.partner2}`)}</span>
      <button class="nv-ghost" id="out" type="button">Salir</button></header>
    <main id="main">${html}</main>
    <p class="nv-foot">${isTeam(w) ? "Orpheo · una marca de El Violín de Ceci" : "Ceci acompaña un número limitado de bodas por temporada."}${state.isAdmin ? `<br><a href="./admin/">Panel de Ceci →</a>` : ""}</p>
  </div></div></div>`;
  $("#out").onclick = () => sb.auth.signOut();
  const o2 = $("#out2"); if (o2) o2.onclick = () => sb.auth.signOut();
}

function route() {
  const r = (location.hash || "#inicio").slice(1), team = isTeam(state.wedding);
  const views = { invitacion: viewInvitation, bienvenida: viewWelcome, historia: viewQuestionnaire, "banda-sonora": viewSoundtrack, dia: viewDia, ficha: viewDia, biblioteca: viewLibrary, contrato: viewContract };
  const vipOnly = ["invitacion", "bienvenida", "historia", "banda-sonora"];
  (team && vipOnly.includes(r) ? viewHome : views[r] || viewHome)();
  window.scrollTo(0, 0);
}

function alertMsg(t) {
  const m = $("#main"); if (!m) return;
  const p = document.createElement("p"); p.className = "msg err"; p.setAttribute("role", "alert"); p.style.margin = "16px 24px 0"; p.textContent = t;
  m.prepend(p); setTimeout(() => p.remove(), 6000);
}

// ---------- 1 · La invitación
function viewInvitation() {
  const w = state.wedding;
  document.body.classList.add("nv");
  app.innerHTML = `<div class="nv"><section class="nv-inv">
    <img class="bg" src="${CECI_PHOTO}" alt="" fetchpriority="high">
    <div class="sh"></div>
    <div class="in">
      <p class="k">El Violín de Ceci</p>
      <div style="flex-grow:1"></div>
      ${state.vipNumber ? `<p class="n">Novia N.º ${String(state.vipNumber).padStart(2, "0")} · Temporada ${esc(season(w))}</p>` : `<p class="n">Novias de Ceci · Temporada ${esc(season(w))}</p>`}
      <h1>${names(w)}</h1>
      <p class="m">Este espacio existe solo para ustedes. Desde hoy, cada nota de su boda la pensamos juntos.</p>
      <p class="s">— Ceci</p>
      <a class="nv-btn" href="#bienvenida">Abrir mi invitación</a>
      <p class="f">Acceso privado · Solo por invitación personal de Ceci</p>
    </div></section></div>`;
  track("vip_invitacion_vista");
}

// ---------- 2 · La carta de Ceci
function viewWelcome() {
  const w = state.wedding;
  document.body.classList.add("nv");
  const letter = state.letter ? paras(state.letter) : `<p>Gracias por elegirme para estar en uno de los días más importantes de su vida.</p><p>Desde hoy, este espacio es suyo.</p>`;
  app.innerHTML = `<div class="nv"><div class="nv-letter-bg">
    <div class="nv-letter-env"><img src="${FOTO("sobre-lacre-olivo")}" alt="" fetchpriority="high"></div>
    <article class="nv-letter">
      <div class="seal"><svg width="64" height="64" viewBox="0 0 148 148" aria-hidden="true"><circle cx="74" cy="74" r="72" fill="none" stroke="#B89A6A" stroke-width="1.4"/><circle cx="74" cy="74" r="64" fill="none" stroke="#B89A6A" stroke-width="0.8"/><text x="74" y="96" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-size="64" fill="#2A2420">C</text></svg></div>
      <p class="nv-eye" style="margin-top:18px;text-align:center">Una carta para ustedes</p>
      <h1>${esc(w.partner1)}, ${esc(w.partner2)}:</h1>
      <div class="body">${letter}</div>
      <p class="sig">Ceci</p>
      <p style="margin:2px 0 0;font-size:11px;color:#6B5D4F">Cecilia Lezcano · El Violín de Ceci</p>
    </article>
    <div class="nv-letter-acts">
      ${state.qstatus?.submitted_at ? "" : `<a class="nv-btn block" href="#historia" data-seen>Contarle nuestra historia</a>`}
      <a class="sec" href="#inicio" data-seen>Entrar a su espacio</a>
    </div></div></div>`;
  $$("[data-seen]").forEach((a) => a.addEventListener("click", () => {
    if (state.me && !state.me.welcome_seen_at) { state.me.welcome_seen_at = new Date().toISOString(); sb.rpc("pwe_mark_welcome_seen", { wid: w.id }).then(() => {}); }
  }));
  track("vip_carta_vista");
}

// ---------- 3 · Su espacio
function camino() {
  const w = state.wedding, team = isTeam(w), pays = state.payments || [];
  const paid = pays.reduce((a, x) => a + Number(x.amount), 0), total = Number(w.total_fee || 0);
  const answered = Object.values(state.answers).filter((a) => a.answer.trim()).length, sent = !!state.qstatus?.submitted_at;
  const days = daysUntil(w.wedding_at, w.time_zone);
  const s = [];
  s.push({ t: "Reserva confirmada", n: pays.length ? `Seña recibida · ${dDay(pays[0].paid_on)}` : ["confirmed", "completed"].includes(w.status) ? "Su fecha está asegurada" : "Se confirma con la seña", done: ["confirmed", "completed"].includes(w.status) || pays.length > 0 });
  s.push({ t: "Contrato firmado", n: w.contract_signed_on ? `Firmado · ${dDay(w.contract_signed_on)}` : w.contract_sent_at || state.contract ? "Listo para leer y aceptar" : `${team ? "Lo estamos" : "Ceci lo está"} preparando`, done: !!w.contract_signed_on, href: "#contrato" });
  if (!team) {
    s.push({ t: "Su historia", n: sent ? "Ceci ya la tiene" : answered ? `${answered} de 8 respuestas` : "Cuéntenle a Ceci quiénes son", done: sent, href: "#historia" });
    const sp = soundtrackProgress(state.moments || []);
    s.push({ t: "Su repertorio", n: sp.total ? (sp.ok === sp.total ? "Confirmado" : `${sp.ok} de ${sp.total} momentos confirmados`) : "Elijan sus canciones con Ceci", done: sp.total > 0 && sp.ok === sp.total, href: "#banda-sonora" });
  }
  s.push({ t: "Coordinación con su planner", n: w.planner_name ? `Con ${w.planner_name}` : "Carguen los datos de su planner", done: !!w.planner_name, href: "#dia" });
  if (total) s.push({ t: "Saldo", n: paid >= total ? "Pagado en su totalidad" : w.balance_due_on ? `Hasta el ${dDay(w.balance_due_on)}` : "Pendiente", done: paid >= total, href: "#dia" });
  s.push({ t: "El gran día", n: fmtDate(w.wedding_at, w.time_zone), done: w.status === "completed" || days < 0 });
  const cur = s.findIndex((x) => !x.done);
  return s.map((x, i) => ({ ...x, cls: x.done ? "done" : i === cur ? "cur" : "next", last: i === s.length - 1 }));
}

function ceciNote() {
  const w = state.wedding;
  if (w.ceci_note) return w.ceci_note;
  const sp = soundtrackProgress(state.moments || []);
  if (!state.qstatus?.submitted_at) return `${w.partner1}, ${w.partner2}: estoy esperando conocer su historia. Cuando la completen, empiezo a pensar su música.`;
  if (!(sp.total && sp.ok === sp.total)) return `${w.partner1}, ${w.partner2}: ya leí su historia. Estoy pensando cada canción para ustedes.`;
  return `${w.partner1}, ${w.partner2}: su música está lista. Nos vemos el gran día.`;
}

// "Su camino": en el celular va en el inicio; en computadoras grandes queda siempre a la derecha.
function caminoHtml(extra = "") {
  const team = isTeam(state.wedding), steps = camino();
  return `<section class="nv-steps${extra}" aria-label="${team ? "Su camino" : "Su camino con Ceci"}">
      <p class="nv-eye">${team ? "Su camino" : "Su camino con Ceci"}</p>
      <p style="margin:8px 0 18px;font-family:var(--se);font-size:22px;line-height:1.3">Así va su boda, paso a paso.</p>
      ${steps.map((s) => `<div class="nv-step ${s.cls}"><div class="rail"><span class="dot">${s.cls === "done" ? `<svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-4.9" fill="none" stroke="#F7F2EA" stroke-width="1.4"/></svg>` : ""}</span>${s.last ? "" : `<span class="line"></span>`}</div>
        <div class="tx"><b>${s.href ? `<a href="${s.href}" style="text-decoration:none">${esc(s.t)}</a>` : esc(s.t)}</b><small>${esc(s.n)}</small><span class="sr">${s.cls === "done" ? "Listo" : s.cls === "cur" ? "En curso" : "Próximamente"}</span></div></div>`).join("")}
    </section>`;
}

// Tablero de computadora (versión A · Conserje): saludo, un solo próximo paso, Ceci presente y lo que viene.
const NEXT = {
  "Reserva confirmada": { h: "Confirmen su fecha", p: "Su fecha queda asegurada con la seña. Si ya la abonaron, Ceci la marca en el día.", img: "sobre-lacre-olivo", cta: "Escribirle a Ceci", wa: true },
  "Contrato firmado": { h: "Lean y acepten su contrato", p: "Lo preparamos con los datos de su boda. Cada uno lo acepta desde su teléfono, en un minuto.", img: "sobre-lacre-olivo", cta: "Ver el contrato" },
  "Su historia": { h: "Cuéntenle a Ceci su historia", p: "Ocho preguntas para que Ceci los conozca antes de elegir una sola nota. Se guarda solo: pueden seguir otro día.", img: "manos-anillos", cta: "Empezar" },
  "Su repertorio": { h: "Elijan la música de cada momento", p: "Escuchen el repertorio de Ceci en violín y marquen lo que los emocione. Ceci sugiere donde falte algo.", img: "violinista-velas", cta: "Elegir canciones" },
  "Coordinación con su planner": { h: "Pásenle a Ceci los datos de su planner", p: "Con eso Ceci coordina los horarios y la entrada de cada momento. Ustedes no tienen que hacer nada más.", img: "velo-novia-jardin", cta: "Cargar datos" },
  "Saldo": { h: "Su saldo", p: "Pueden ver lo abonado y lo que falta en El día y su reserva.", img: "velo-novia-jardin", cta: "Ver detalle" },
  "El gran día": { h: "Ya está todo listo", p: "Disfruten. Ceci llega antes, prueba el sonido y se ocupa de cada entrada.", img: "velo-novia-noche", cta: "Ver el día" },
};
function deskHome(d) {
  const w = state.wedding, team = isTeam(w), steps = camino();
  const waiting = (s) => s.t === "Contrato firmado" && !w.contract_sent_at && !state.contract;
  const cur = steps.find((s) => !s.cls.includes("done") && !waiting(s)) || steps[steps.length - 1];
  const nx = NEXT[cur.t] || NEXT["El gran día"];
  const later = steps.filter((s) => s.cls !== "done" && s !== cur).slice(0, 3);
  const hr = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: w.time_zone || "America/Asuncion" }).format(new Date()));
  const hola = hr < 12 ? "Buen día" : hr < 20 ? "Buenas tardes" : "Buenas noches";
  const hoy = new Intl.DateTimeFormat("es-PY", { weekday: "long", day: "numeric", month: "long", timeZone: w.time_zone || "America/Asuncion" }).format(new Date());
  const href = nx.wa ? waCeci(w) : cur.href || "#dia";
  return `<div class="nv-desk">
    <div class="dk-head"><div><p class="nv-eye">${esc(hoy)}</p><h1>${hola},<br>${esc(w.partner1)} y ${esc(w.partner2)}.</h1></div>
      ${d > 0 ? `<div class="dk-days"><b>${d}</b><small>${d === 1 ? "día" : "días"} para el gran día</small></div>` : ""}</div>
    <a class="dk-next" href="${href}"${nx.wa ? ' target="_blank" rel="noopener"' : ""} data-ev="vip_proximo_paso">
      <img src="${FOTO(nx.img)}" alt="" fetchpriority="high">
      <div><p class="nv-eye">Su próximo paso</p><h2>${esc(nx.h)}</h2><p>${esc(nx.p)}</p>
        <span class="go"><span class="nv-btn">${esc(nx.cta)}</span><small>${esc(cur.n)}</small></span></div></a>
    <div class="dk-row">
      <section class="dk-note">${team ? `<p class="nv-eye">Quién toca en su boda</p><p class="t">${esc(playerOf(w))}, violinista de Orpheo, con la dirección musical de Ceci Lezcano.</p>`
        : `<p class="nv-eye">Una nota de Ceci</p><p class="t">“${esc(ceciNote())}”</p>
        <div class="sig"><img src="${CECI_PHOTO}" alt=""><span>Ceci</span><a href="#bienvenida">Releer su carta</a></div>`}</section>
      <section class="dk-later"><p class="nv-eye">Más adelante</p>
        ${later.length ? later.map((s) => `<a href="${s.href || "#dia"}"><b>${esc(s.t)}</b><small>${esc(s.n)}</small></a>`).join("") : `<p class="t">No queda nada pendiente. Solo disfrutar.</p>`}</section>
    </div>
  </div>`;
}

function viewHome() {
  const w = state.wedding, team = isTeam(w), d = daysUntil(w.wedding_at, w.time_zone);
  const where = [w.venue, w.city].filter(Boolean).join(", ");
  const meta = `${fmtDate(w.wedding_at, w.time_zone)}${where ? " · " + esc(where) : ""}`;
  const count = d > 1 ? `<b>${d} <small>días</small></b>` : d === 1 ? `<b><small>Mañana es el gran día</small></b>` : d === 0 ? `<b><small>Hoy es el gran día</small></b>` : `<b><small>Ya son parte de nuestra historia</small></b>`;
  page(`${deskHome(d)}<div class="nv-mob">
    ${state.cover ? `<div class="nv-cover"><img src="${esc(state.cover)}" alt="${esc(w.partner1)} y ${esc(w.partner2)}"><div class="sh"></div>
      <label class="chg">${cam("#FBF8F3")}Cambiar foto<input type="file" id="cv" accept="image/jpeg,image/png,image/webp" hidden></label>
      <button class="chg del" type="button" id="cv-del" aria-label="Quitar la foto y volver a la portada original">Quitar</button>
      <div class="txt"><h1>${names(w)}</h1><p class="meta">${meta}</p></div></div>`
    : team ? `<div class="nv-cover"><img src="${FOTO("novios-atardecer-campo")}" alt="" fetchpriority="high" style="object-position:52% 50%"><div class="sh"></div>
      <div class="txt"><h1>${names(w)}</h1><p class="meta">${meta}</p></div></div>
      <p style="margin:12px 0 0;text-align:center"><label class="nv-pill" style="padding:0 18px">${cam("#7A5C34")}Agregar una foto de ustedes<input type="file" id="cv" accept="image/jpeg,image/png,image/webp" hidden></label></p>`
    : `<div class="nv-night ph">
      <img class="bg" src="${FOTO("velo-novia-noche")}" alt="" fetchpriority="high"><div class="sh"></div>
      <div class="frame"></div>
      <div class="in"><p class="k">${state.vipNumber ? `Novia N.º ${String(state.vipNumber).padStart(2, "0")} · ` : "Novias de Ceci · "}Temporada ${esc(season(w))}</p>
        ${seal(w, 96, "#F3EADB", "#D8C3A0")}
        <h1>${names(w)}</h1><div class="rule"></div><p class="meta">${meta}</p></div>
    </div>
    <p style="margin:12px 0 0;text-align:center"><label class="nv-pill" style="padding:0 18px">${cam("#7A5C34")}Agregar una foto de ustedes<input type="file" id="cv" accept="image/jpeg,image/png,image/webp" hidden></label></p>`}
    <p class="msg" id="cvm" role="status" style="margin:12px 24px 0;display:none"></p>
    <div class="nv-grid">
    <div class="nv-count"><p class="nv-eye" style="color:#6B5D4F">${d > 1 ? "Faltan" : "&nbsp;"}</p>${count}</div>
    ${team ? `<div class="nv-card"><p class="nv-eye">Quién toca en su boda</p><p class="t">${esc(playerOf(w))}, violinista de Orpheo, con la dirección musical de Ceci Lezcano.</p></div>`
      : `<div class="nv-card"><p class="nv-eye">Una nota de Ceci</p><p class="t">${esc(ceciNote())}</p>
      <a class="nv-pill" style="margin-top:20px" href="#bienvenida">${play}Releer su carta</a></div>`}
    ${caminoHtml()}
    <nav class="nv-nav" aria-label="Secciones">
      ${team ? "" : `<a href="#banda-sonora" style="--img:url(${FOTO("violinista-velas")})"><span><b>Su música</b><small>Elijan sus canciones, con la guía de Ceci</small></span>${chev}</a>
      <a href="#historia" style="--img:url(${FOTO("manos-anillos")})"><span><b>Su historia</b><small>${state.qstatus?.submitted_at ? "La que le contaron a Ceci" : "Cuéntenle quiénes son"}</small></span>${chev}</a>`}
      <a href="#contrato" style="--img:url(${FOTO("sobre-lacre-olivo")})"><span><b>Su contrato</b><small>${state.contract && Object.keys(state.contract.sigs).length === 2 ? "Aceptado por los dos · descárguenlo" : state.contract ? "Falta una aceptación" : w.contract_signed_on ? "Firmado" : w.contract_sent_at ? "Léanlo y acéptenlo en línea" : "Su contrato está siendo preparado"}</small></span>${chev}</a>
      <a href="#dia" style="--img:url(${FOTO("velo-novia-jardin")})"><span><b>El día y su reserva</b><small>Coordinación con su planner, pagos y ficha musical</small></span>${chev}</a>
      <a href="#biblioteca" style="--img:url(${FOTO("violin-capilla")})"><span><b>${team ? "Guías para su boda" : "La biblioteca privada"}</b><small>${team ? "Protocolo de entradas y Wedding Journal" : "Lo que Ceci aprendió en cientos de bodas"}</small></span>${chev}</a>
    </nav>
    <div class="nv-dark"><p style="margin:0;font-family:var(--se);font-size:22px;line-height:1.3">${team ? "Coordinación de Orpheo" : "Su línea directa con Ceci"}</p>
      <p style="margin:8px 0 0;font-size:12px;line-height:1.6;color:#D9CDBB">${team ? "Les respondemos en el día." : "Les responde personalmente, en el día."}</p>
      <a class="nv-btn light block" style="margin-top:20px" href="${waCeci(w)}" target="_blank" rel="noopener" data-ev="vip_linea_directa">${team ? "Escribirnos" : "Escribirle a Ceci"}</a></div>
    </div></div>`, { home: true });
  $("#cv").onchange = (e) => uploadCover(e.target.files[0]);
  const del = $("#cv-del");
  if (del) del.onclick = async () => {
    if (!del.dataset.armed) { del.dataset.armed = 1; del.textContent = "¿Quitar? Tocá de nuevo"; setTimeout(() => { if (del.isConnected) { delete del.dataset.armed; del.textContent = "Quitar"; } }, 4000); return; }
    del.disabled = true;
    const { error } = await sb.rpc("pwe_set_cover", { wid: w.id, p_path: null });
    if (error) { del.disabled = false; const m = $("#cvm"); m.style.display = "block"; m.className = "msg err"; m.textContent = errText(error); return; }
    state.wedding.cover_path = null; state.cover = ""; track("vip_portada_quitada"); viewHome();
  };
  $$("[data-ev]").forEach((a) => a.addEventListener("click", () => track(a.dataset.ev)));
}

// Achica la foto en el teléfono antes de subirla (máx. 1800 px, WebP).
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.86));
    return blob && blob.size < file.size ? new File([blob], "portada.webp", { type: "image/webp" }) : file;
  } catch (e) { return file; }
}
async function uploadCover(f) {
  if (!f) return;
  const w = state.wedding, m = $("#cvm"); m.style.display = "block"; m.className = "msg"; m.textContent = "Subiendo su foto…";
  const file = await shrink(f);
  if (file.size > 8 * 1024 * 1024) { m.className = "msg err"; m.textContent = "La foto pesa más de 8 MB. Probá con otra."; return; }
  const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[file.type] || "jpg";
  const path = `${w.id}/cover/pareja-${Date.now()}.${ext}`;
  const up = await sb.storage.from("pwe-private").upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) { m.className = "msg err"; m.textContent = errText(up.error); return; }
  const { error } = await sb.rpc("pwe_set_cover", { wid: w.id, p_path: path });
  if (error) { m.className = "msg err"; m.textContent = errText(error); return; }
  state.wedding.cover_path = path; state.cover = (await signedUrl(path)) || "";
  track("vip_portada_subida"); viewHome();
}

// ---------- 4 · Su música (por ahora, el armado de repertorio que ya existe)
function viewSoundtrack() {
  page(`${hero("violinista-velas", "50% 40%")}<div class="nv-pad"><h1 class="nv-h1">Su música</h1><p class="nv-lead">Ustedes eligen las canciones que los representan. Ceci sugiere donde falte algo y lo hace sonar a su manera.</p></div>
    <div class="nv-embed" id="st">${nvLoader("Preparando su banda sonora…")}</div>`, { title: "Su música", view: "musica" });
  renderSoundtrack($("#st"), { wedding: state.wedding, isAdmin: false, userId: state.user.id, members: state.members, timeZone: state.wedding.time_zone,
    onChange: async () => { try { state.moments = (await loadSoundtrack(state.wedding.id)).moments; } catch (e) {} } });
}

// ---------- 5 · El día y su reserva
function viewDia() {
  const w = state.wedding, team = isTeam(w), pays = state.payments || [];
  const paid = pays.reduce((a, x) => a + Number(x.amount), 0), total = Number(w.total_fee || 0), due = Math.max(total - paid, 0);
  const ok = ["confirmed", "completed"].includes(w.status) || pays.length > 0;
  page(`${hero("velo-novia-jardin", "50% 45%")}<div class="nv-pad"><h1 class="nv-h1">El día</h1><p class="nv-lead">${team ? "Coordinamos todo con su planner para que ustedes solo lo vivan." : "Ustedes no tienen que coordinar nada: Ceci lo habla con su planner."}</p></div>
    <div class="nv-card nv-calcard">${suDia(w)}</div>
    <div class="nv-embed" id="fi"></div>
    <div class="nv-sec"><h2>Su reserva</h2></div>
    <div class="nv-res"><h3><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="none" stroke="#D8C3A0" stroke-width="1.2"/>${ok ? `<path d="M5.5 9.2l2.3 2.3 4.7-4.9" fill="none" stroke="#D8C3A0" stroke-width="1.2"/>` : ""}</svg>${ok ? "Su fecha está asegurada" : "Su reserva se confirma con la seña"}</h3>
      <dl><div><dt>Paquete</dt><dd>${esc(w.package_name || PACKAGES[w.package] || "")}</dd></div>
      <div><dt>Contrato</dt><dd>${w.contract_signed_on ? `Firmado · ${esc(dDay(w.contract_signed_on))}` : "Pendiente de firma"} · <a href="#contrato" style="color:#D8C3A0">Ver</a></dd></div>
      ${total ? `<div><dt>Total</dt><dd>${money(total, w.currency)}</dd></div><div><dt>Saldo</dt><dd>${due ? `${money(due, w.currency)}${w.balance_due_on ? ` · hasta el ${esc(dDay(w.balance_due_on))}` : ""}` : "Pagado ✓"}</dd></div>` : ""}</dl></div>
    ${pays.length ? `<div class="nv-list"><ul>${pays.map((x) => `<li><span>${esc(x.concept)} · ${esc(dDay(x.paid_on))}</span><small>${money(x.amount, w.currency)}</small></li>`).join("")}</ul></div>` : ""}
    <p style="margin:18px 28px 0;font-size:12px;line-height:1.6;color:#6B5D4F">¿Alguna duda con lo práctico? <a href="${waCeci(w)}" target="_blank" rel="noopener" style="color:#7A5C34">${team ? "Escríbannos" : "Escríbanle a Ceci"}</a>.</p>`, { title: "El día y su reserva", view: "dia" });
  renderFicha($("#fi"));
}

// ---------- Su contrato (aceptación electrónica)
const fmtDT = (iso, tz) => new Intl.DateTimeFormat("es-PY", { dateStyle: "long", timeStyle: "short", timeZone: tz || "America/Asuncion" }).format(new Date(iso));
function loadJsPdf() {
  if (window.jspdf) return Promise.resolve();
  return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = "./vendor/jspdf.umd.min.js"; s.onload = ok; s.onerror = () => ko(new Error("No se pudo preparar el PDF.")); document.head.appendChild(s); });
}
const sigLine = (c, n) => { const s = c.sigs[n]; const name = n === 1 ? c.signer1_name : c.signer2_name, ci = n === 1 ? c.signer1_ci : c.signer2_ci; return s ? `${name} (C.I. ${ci}) aceptó el ${fmtDT(s.accepted_at, state.wedding.time_zone)} · ${s.accepted_email || ""}${s.ip ? " · IP " + s.ip : ""}` : `${name} (C.I. ${ci}): pendiente de aceptar`; };
async function contractPdf(c) {
  await loadJsPdf();
  const w = state.wedding, { jsPDF } = window.jspdf, doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const M = 20, W = 210 - 2 * M; let y = 22;
  const foot = () => { doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(120); doc.text(`Contrato aceptado electrónicamente · Huella ${c.body_sha256.slice(0, 16)}…`, M, 289); doc.setTextColor(30); };
  c.body.split("\n").forEach((ln, i) => {
    const title = i === 0, head = /^[A-ZÁÉÍÓÚÑ]+\.\s/.test(ln) && ln === ln.toUpperCase();
    const set = () => { doc.setFont("helvetica", title || head ? "bold" : "normal"); doc.setFontSize(title ? 13 : 10); };
    set();
    const parts = ln.trim() ? doc.splitTextToSize(ln, W) : [""];
    for (const p of parts) { if (y > 278) { foot(); doc.addPage(); y = 22; set(); } if (title) doc.text(p, 105, y, { align: "center" }); else doc.text(p, M, y); y += title ? 8 : 5; }
    if (!ln.trim()) y += 1;
  });
  if (y > 225) { foot(); doc.addPage(); y = 22; }
  y += 6; doc.setDrawColor(184, 154, 106); doc.line(M, y, M + W, y); y += 7;
  doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text("Constancia de aceptación electrónica", M, y); y += 6;
  doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  [sigLine(c, 1), sigLine(c, 2), `Huella del texto (SHA-256): ${c.body_sha256}`, "Aceptado en la plataforma privada de El Violín de Ceci (Novias de Ceci), conforme a la Ley N.º 6822/2021."]
    .forEach((s) => { doc.splitTextToSize(s, W).forEach((p) => { doc.text(p, M, y); y += 4.8; }); y += 1; });
  foot();
  doc.save(`contrato-${(w.partner1 + "-" + w.partner2).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`);
}
// Texto del contrato en párrafos, para poder marcar los que tienen notas.
let ctNotes = [];
function renderBody(body) {
  const box = $("#ct-body"); if (!box) return;
  box.innerHTML = body.split(/\n/).map((ln, i) => (ln.trim() ? `<p data-i="${i}">${esc(ln)}</p>` : "")).join("");
  markNotes();
}
function markNotes() {
  $$("#ct-body p[data-i]").forEach((p) => p.classList.toggle("has-note", ctNotes.some((n) => n.quote && p.textContent.includes(n.quote.slice(0, 60)))));
}
async function initNotes(w) {
  const box = $("#ct-notes"); if (!box) return;
  const bar = document.createElement("div");
  bar.className = "ct-selbar"; bar.hidden = true;
  bar.innerHTML = `<button class="nv-btn solid" type="button">Agregar nota</button>`;
  document.body.appendChild(bar);
  let quote = "";
  const onSel = () => {
    if (!document.body.contains(box)) { document.removeEventListener("selectionchange", onSel); bar.remove(); return; }
    const s = document.getSelection(), txt = s ? s.toString().trim() : "";
    const inside = s && s.rangeCount && $("#ct-body").contains(s.getRangeAt(0).commonAncestorContainer);
    if (inside && txt.length > 2) { quote = txt.slice(0, 600); bar.hidden = false; } else if (!bar.matches(":hover")) bar.hidden = true;
  };
  document.addEventListener("selectionchange", onSel);
  bar.querySelector("button").onmousedown = (e) => e.preventDefault();
  bar.querySelector("button").onclick = () => { bar.hidden = true; openForm(quote); document.getSelection()?.removeAllRanges(); };
  const draw = async () => {
    const { data } = await sb.from("pwe_contract_notes").select("*").eq("wedding_id", w.id).order("created_at");
    ctNotes = data || []; markNotes();
    box.innerHTML = `<p class="nv-eye">Sus notas para ${isTeam(w) ? "nosotros" : "Ceci"}</p>
      <div id="ct-form-note"></div>
      ${ctNotes.length ? ctNotes.map((n) => `<article class="ct-note${n.resolved_at ? " ok" : ""}">
        ${n.quote ? `<blockquote>${esc(n.quote)}</blockquote>` : ""}<p>${esc(n.body)}</p>
        ${n.reply ? `<p class="rp"><b>${isTeam(w) ? "Orpheo" : "Ceci"}:</b> ${esc(n.reply)}</p>` : ""}
        <small>${n.resolved_at ? "Resuelta" : n.reply ? "Respondida" : "Esperando respuesta"}${!n.reply && !n.resolved_at && n.author_id === state.user.id ? ` · <button type="button" class="nv-ghost" data-del="${n.id}" style="min-height:auto;padding:0">Borrar</button>` : ""}</small></article>`).join("")
        : `<p style="margin:10px 0 0;font-size:13px;color:#6B5D4F">Todavía no dejaron notas.</p>`}
      <button class="nv-btn block" type="button" id="ct-add" style="margin-top:16px">Agregar una nota general</button>`;
    $("#ct-add").onclick = () => openForm("");
    $$("[data-del]", box).forEach((b) => b.onclick = async () => {
      if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "¿Borrar? Tocá de nuevo"; return; }
      await sb.from("pwe_contract_notes").delete().eq("id", b.dataset.del); draw();
    });
  };
  const openForm = (q) => {
    const f = $("#ct-form-note");
    f.innerHTML = `<form class="ct-note new">${q ? `<blockquote>${esc(q)}</blockquote>` : ""}
      <label class="ct-l" for="ct-nb">Su nota</label><textarea id="ct-nb" class="ct-in" rows="3" maxlength="1500" placeholder="Por ejemplo: ¿podemos cambiar el horario de llegada?"></textarea>
      <div style="display:flex;gap:10px;margin-top:10px"><button class="nv-btn solid" type="submit">Guardar nota</button><button class="nv-btn" type="button" id="ct-nc">Cancelar</button></div><p id="ct-ne" role="alert" style="margin:8px 0 0;font-size:12px;color:#A3402A"></p></form>`;
    f.scrollIntoView({ behavior: "smooth", block: "center" }); $("#ct-nb").focus();
    $("#ct-nc").onclick = () => (f.innerHTML = "");
    f.querySelector("form").onsubmit = async (e) => {
      e.preventDefault(); const body = $("#ct-nb").value.trim(); if (!body) return;
      const { error } = await sb.from("pwe_contract_notes").insert({ wedding_id: w.id, quote: q || null, body });
      if (error) { $("#ct-ne").textContent = errText(error); return; }
      track("vip_contrato_nota"); draw();
    };
  };
  draw();
}

async function viewContract() {
  const w = state.wedding, c = state.contract;
  if (!c && w.contract_signed_on) {
    page(`<div class="nv-pad"><h1 class="nv-h1">Su contrato</h1><p class="nv-lead">Su contrato ya está firmado (${esc(dDay(w.contract_signed_on))}). Si necesitan una copia, pídansela a ${isTeam(w) ? "nosotros" : "Ceci"}.</p></div>`, { title: "Su contrato", view: "contrato" });
    return;
  }
  if (!c && !w.contract_sent_at) {
    const sg = w.contract_signers || {}, who = isTeam(w) ? "nosotros" : "Ceci";
    page(`${hero("sobre-lacre-olivo", "50% 35%")}<div class="nv-pad"><h1 class="nv-h1">Su contrato</h1><p class="nv-lead">Su contrato está siendo preparado.</p></div>
      <div class="nv-card"><p class="t" style="margin-top:0">${isTeam(w) ? "Estamos preparando" : "Ceci está preparando"} su contrato con los datos de su boda. Cuando esté listo lo van a ver acá para leerlo con calma, dejar notas si algo no les cierra y aceptarlo desde el teléfono.</p></div>
      <form class="nv-card" id="sg-form" novalidate>
        <p class="nv-eye">Opcional · Adelántenle sus datos</p>
        <p style="margin:8px 0 0;font-size:13px;line-height:1.6;color:#5E5146">Si quieren, carguen el nombre completo y la cédula de los dos. ${who === "Ceci" ? "Ceci los usa" : "Los usamos"} para el contrato y después no tienen que escribirlos de nuevo.</p>
        ${[1, 2].map((n) => `<fieldset class="ct-fs"><legend>Contratante ${n}</legend>
          <label class="ct-l" for="sg-n${n}">Nombre y apellido</label><input class="ct-in" id="sg-n${n}" maxlength="120" autocomplete="off" value="${esc(sg["n" + n] || (n === 1 ? w.partner1 : w.partner2))}">
          <label class="ct-l" for="sg-c${n}">Número de cédula</label><input class="ct-in" id="sg-c${n}" inputmode="numeric" maxlength="15" placeholder="Solo números" value="${esc(sg["c" + n] || "")}"></fieldset>`).join("")}
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px"><button class="nv-btn solid" type="submit">Guardar mis datos</button><a class="nv-btn" id="sg-wa" href="#" target="_blank" rel="noopener">Enviar por WhatsApp</a></div>
        <p id="sg-msg" role="status" style="margin:10px 0 0;font-size:12px;color:#6B5D4F">${sg.at ? `Ya ${who === "Ceci" ? "le pasaron" : "nos pasaron"} sus datos. Pueden corregirlos cuando quieran.` : ""}</p>
      </form>`, { title: "Su contrato", view: "contrato" });
    const val = (id) => $(id).value.trim();
    const waLink = () => {
      const txt = `¡Hola${who === "Ceci" ? " Ceci" : ""}! Somos ${w.partner1} y ${w.partner2}. Estos son nuestros datos para el contrato:\n` +
        [1, 2].map((n) => `• ${val("#sg-n" + n) || "—"} · C.I. ${val("#sg-c" + n) || "—"}`).join("\n");
      return `https://wa.me/${CECI_PHONE}?text=${encodeURIComponent(txt)}`;
    };
    $("#sg-wa").onclick = (e) => { e.currentTarget.href = waLink(); track("vip_contrato_datos_whatsapp"); };
    $("#sg-form").onsubmit = async (e) => {
      e.preventDefault(); const b = e.submitter; b.disabled = true; const m = $("#sg-msg");
      const { error } = await sb.rpc("pwe_set_contract_signers", { wid: w.id, n1: val("#sg-n1"), c1: val("#sg-c1"), n2: val("#sg-n2"), c2: val("#sg-c2") });
      b.disabled = false;
      if (error) { m.style.color = "#A3402A"; m.textContent = errText(error); return; }
      m.style.color = "#6B5D4F"; m.textContent = `Listo, ${who === "Ceci" ? "Ceci ya tiene" : "ya tenemos"} sus datos. Pueden corregirlos cuando quieran.`;
      state.wedding.contract_signers = { n1: val("#sg-n1"), c1: val("#sg-c1"), n2: val("#sg-n2"), c2: val("#sg-c2"), at: new Date().toISOString() };
      track("vip_contrato_datos");
    };
    return;
  }
  const done = c && c.sigs[1] && c.sigs[2];
  const slots = c ? [1, 2].filter((n) => !c.sigs[n]) : [1, 2];
  const name = (n) => c ? (n === 1 ? c.signer1_name : c.signer2_name) : "";
  page(`<div class="nv-pad"><h1 class="nv-h1">Su contrato</h1><p class="nv-lead">${done ? "Aceptado por los dos." : c ? `Falta que acepte ${esc(name(slots[0]))}.` : "Lo preparamos con los datos de su boda. Léanlo con calma: si algo no está bien, escríbannos antes de aceptarlo."}</p></div>
    <div id="ct-miss"></div>
    <div class="nv-card"><div class="ct-body" id="ct-body">${nvLoader("Preparando su contrato…")}</div>
      ${done ? "" : `<p class="ct-tip">¿Algo no les cierra? Seleccionen el texto y toquen <b>Agregar nota</b>. Ceci la ve y les responde acá.</p>`}</div>
    ${done ? "" : `<section class="nv-card" id="ct-notes"></section>`}
    ${c ? `<div class="nv-card"><p class="nv-eye">Aceptaciones</p><ul class="ct-ev">${[1, 2].map((n) => `<li>${c.sigs[n] ? "✓ " : "○ "}${esc(sigLine(c, n))}</li>`).join("")}</ul>
      ${done ? `<button class="nv-btn solid block" type="button" id="ct-pdf" style="margin-top:18px">Descargar PDF</button>` : `<button class="nv-btn block" type="button" id="ct-pdf" style="margin-top:18px">Descargar copia (falta una aceptación)</button>`}<p id="ct-msg" role="status" style="margin:8px 0 0;font-size:12px;color:#6B5D4F"></p></div>` : ""}
    ${done ? "" : `<form class="nv-card" id="ct-form" novalidate>
      <p class="nv-eye">${c ? "Segunda aceptación" : "Quiénes firman"}</p>
      ${c ? "" : [1, 2].map((n) => `<fieldset class="ct-fs"><legend>Contratante ${n}</legend>
        <label class="ct-l" for="ct-n${n}">Nombre y apellido</label><input class="ct-in" id="ct-n${n}" maxlength="120" autocomplete="off" value="${esc((w.contract_signers || {})["n" + n] || (n === 1 ? w.partner1 : w.partner2))}">
        <label class="ct-l" for="ct-c${n}">Número de cédula</label><input class="ct-in" id="ct-c${n}" inputmode="numeric" maxlength="15" placeholder="Solo números" value="${esc((w.contract_signers || {})["c" + n] || "")}"></fieldset>`).join("")}
      <p class="ct-l" style="margin-top:18px">¿Quién acepta ahora?</p>
      <div class="ct-who">${slots.map((n, i) => `<label class="ct-chk" style="margin-top:8px"><input type="radio" name="slot" value="${n}" ${i === 0 ? "checked" : ""}> <span id="ct-who${n}">${c ? esc(name(n)) : `Contratante ${n}`}</span></label>`).join("")}</div>
      <label class="ct-chk"><input type="checkbox" id="ct-ok"> <span>Leí el contrato completo y acepto sus términos. Entiendo que esta aceptación tiene el mismo valor que mi firma.</span></label>
      <div id="ct-err" role="alert"></div>
      <button class="nv-btn solid block" type="submit" id="ct-go" disabled style="margin-top:14px">Aceptar contrato</button>
      <p style="margin:10px 0 0;font-size:11px;line-height:1.6;color:#6B5D4F">Cada uno acepta por separado (pueden hacerlo desde el mismo teléfono). Se guarda una copia exacta del texto, la fecha y hora y la cuenta con la que ingresaron.</p>
    </form>`}`, { title: "Su contrato", view: "contrato" });
  if ($("#ct-pdf")) $("#ct-pdf").onclick = async (e) => { e.target.disabled = true; try { await contractPdf(c); } catch (err) { $("#ct-msg").textContent = err.message; } e.target.disabled = false; };
  if (done) { $("#ct-body").textContent = c.body; return; }
  initNotes(w);
  let hash = "", missing = [], t;
  const v = (id) => ($(id) ? $(id).value.trim() : "");
  const okName = (s) => s.length >= 5 && s.includes(" "), okCi = (s) => /^[0-9][0-9.]{2,14}$/.test(s);
  const preview = async () => {
    const { data, error } = await sb.rpc("pwe_contract_preview", { wid: w.id, n1: v("#ct-n1"), c1: v("#ct-c1"), n2: v("#ct-n2"), c2: v("#ct-c2") });
    if (error) { $("#ct-body").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`; return; }
    if (data.pending) { await loadAll(); viewContract(); return; }
    hash = data.hash; missing = data.missing || [];
    renderBody(data.body);
    $("#ct-miss").innerHTML = missing.length ? `<p class="msg" style="margin:18px 24px 0">${isTeam(w) ? "Todavía tenemos" : "Ceci todavía tiene"} que completar ${esc(missing.join(", "))}. Les avisamos cuando esté listo para aceptar.</p>` : "";
    check();
  };
  const check = () => {
    const filled = c || (okName(v("#ct-n1")) && okName(v("#ct-n2")) && okCi(v("#ct-c1")) && okCi(v("#ct-c2")));
    if (!c) [1, 2].forEach((n) => { const s = $("#ct-who" + n); if (s) s.textContent = v("#ct-n" + n) || `Contratante ${n}`; });
    $("#ct-go").disabled = !(hash && !missing.length && $("#ct-ok").checked && filled);
  };
  ["#ct-n1", "#ct-c1", "#ct-n2", "#ct-c2"].forEach((id) => $(id) && $(id).addEventListener("input", () => { hash = ""; check(); clearTimeout(t); t = setTimeout(preview, 500); }));
  $("#ct-ok").onchange = check;
  $("#ct-form").onsubmit = async (e) => {
    e.preventDefault(); const b = $("#ct-go"); b.disabled = true; b.textContent = "Guardando…"; $("#ct-err").innerHTML = "";
    const slot = +($("#ct-form").querySelector("[name=slot]:checked")?.value || slots[0]);
    const { error } = await sb.rpc("pwe_accept_contract", { wid: w.id, p_slot: slot, n1: v("#ct-n1"), c1: v("#ct-c1"), n2: v("#ct-n2"), c2: v("#ct-c2"), p_hash: hash, p_ua: navigator.userAgent });
    if (error) { $("#ct-err").innerHTML = `<p class="msg err" style="margin:12px 0 0">${esc(errText(error))}</p>`; b.textContent = "Aceptar contrato"; await preview(); return; }
    state.wedding = (await sb.from("pwe_weddings").select("*").eq("id", w.id).single()).data || state.wedding;
    await loadAll(); track("vip_contrato_aceptado"); viewContract();
  };
  preview();
}

// ---------- 6 · La biblioteca privada
function viewLibrary() {
  const w = state.wedding, team = isTeam(w), p = playerOf(w);
  page(`${hero("violin-capilla", "40% 50%")}<div class="nv-pad"><h1 class="nv-h1">${team ? "Guías para su boda" : "La biblioteca privada"}</h1><p class="nv-lead">${team ? "Lo esencial para que cada entrada salga perfecta." : "Lo que Ceci aprendió en cientos de bodas, para ustedes."}</p></div>
    ${team ? "" : `<div class="nv-card" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><img src="img/guia-completa-portada.jpg" alt="" width="110" height="155" loading="lazy" style="border-radius:3px;box-shadow:0 8px 18px rgba(0,0,0,.15)">
      <div style="flex:1 1 200px"><p class="nv-eye">De regalo</p><p class="t" style="margin-top:6px">Nos comprometimos, ¿y ahora qué?</p><p style="margin:6px 0 0;font-size:13px;line-height:1.6;color:#5E5146">La guía completa de Ceci para organizar su boda paso a paso.</p>
      <button class="nv-btn solid" style="margin-top:14px" type="button" id="gift-dl">Descargar la guía</button><p id="gift-msg" style="margin:8px 0 0;font-size:12px;color:#6B5D4F"></p></div></div>`}
    <div class="nv-card"><p class="nv-eye">El protocolo de cada entrada</p>
      <ul style="margin:14px 0 0;padding-left:18px;font-size:14px;line-height:1.7;color:#3A2F27"><li>Caminen sin apuro: la música acompaña su paso.</li><li>Cada entrada tiene su tema: ${esc(p)} cambia al siguiente cuando la persona llega a su lugar.</li><li>El celebrante, juez o jueza necesita micrófono.</li><li>Acuerden con su planner quién da la señal de cada entrada.</li></ul></div>
    ${team ? "" : `<div class="nv-sec"><h2>Guías exclusivas</h2><p style="margin:6px 0 0;font-size:13px;color:#6B5D4F">Lo que Ceci solo comparte con sus novias.</p></div>
    <nav class="nv-nav" aria-label="Guías exclusivas"><a href="../blog/el-protocolo-musical/"><span><b>El protocolo musical</b><small>Guía exclusiva</small></span>${chev}</a><a href="../blog/como-armar-el-timing-de-tu-boda/"><span><b>Cómo armar el timing de tu boda sin convertirla en una carrera contra el reloj</b><small>Guía exclusiva</small></span>${chev}</a><a href="../blog/el-ensayo-de-boda/"><span><b>El ensayo de boda</b><small>Guía exclusiva</small></span>${chev}</a><a href="../blog/como-disenar-el-momento-wow-de-una-boda/"><span><b>Cómo diseñar el momento WOW de una boda sin caer en una producción forzada</b><small>Guía exclusiva</small></span>${chev}</a><a href="../blog/lo-que-una-violinista-necesita-de-una-wedding-planner/"><span><b>Lo que una violinista necesita de una wedding planner para crear una ceremonia inolvidable</b><small>Guía exclusiva</small></span>${chev}</a><a href="../blog/segundos-antes-de-que-se-abran-las-puertas/"><span><b>Lo que sucede segundos antes de que se abran las puertas</b><small>Guía exclusiva</small></span>${chev}</a></nav>`}
    <nav class="nv-nav" aria-label="Más guías"><a href="../blog/" target="_blank" rel="noopener"><span><b>Wedding Journal</b><small>Guías de Ceci para diseñar la música de su boda</small></span>${chev}</a></nav>`, { title: team ? "Guías" : "Biblioteca privada", view: "biblioteca" });
  const gift = $("#gift-dl");
  if (gift) gift.onclick = async () => {
    gift.disabled = true; gift.textContent = "Preparando…"; const msg = $("#gift-msg");
    try {
      const { data: { session } } = await sb.auth.getSession();
      const r = await fetch("https://tu-boda-organizada.vercel.app/api/vip-guide", { headers: { Authorization: "Bearer " + session.access_token } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) throw new Error(j.error || "No pudimos preparar la guía.");
      location.href = j.url; msg.textContent = "¡Listo! La descarga empieza en un momento.";
      track("vip_guia_descarga");
    } catch (e) { msg.textContent = e.message; }
    gift.disabled = false; gift.textContent = "Descargar la guía";
  };
}

// ---------- 7 · Su historia (las 8 preguntas, como una charla con Ceci)
let qIndex = 0;
function viewQuestionnaire() {
  const w = state.wedding, sent = !!state.qstatus?.submitted_at;
  if (sent) {
    page(`${hero("manos-anillos", "50% 50%")}<div class="nv-pad"><h1 class="nv-h1">Su historia</h1><p class="nv-lead">Se la contaron a Ceci el ${esc(fmtDate(state.qstatus.submitted_at, w.time_zone))}. Si quieren cambiar algo, pídanle que la reabra.</p></div>
      <div class="nv-card"><dl class="nv-review" style="margin:-22px 0 0">${QUESTIONS.map((q, i) => `<dt>${esc(q)}</dt><dd>${esc(state.answers[i + 1]?.answer || "")}</dd>`).join("")}</dl></div>`, { title: "Su historia", view: "historia" });
    return;
  }
  if (qIndex === QUESTIONS.length) return viewQReview();
  const i = qIndex, a = state.answers[i + 1];
  const who = a?.updated_by ? state.members.find((m) => m.user_id === a.updated_by)?.email : "";
  page(`${i === 0 && !a?.answer ? hero("manos-anillos", "50% 50%") : ""}<div class="nv-q">
      <div class="nv-dots" role="tablist" aria-label="Preguntas">${QUESTIONS.map((_, k) => `<button role="tab" type="button" aria-label="Pregunta ${k + 1}" aria-selected="${k === i}" class="${k <= i ? "on" : ""} ${state.answers[k + 1]?.answer?.trim() ? "has" : ""}" data-q="${k}"></button>`).join("")}</div>
      <p style="margin:10px 0 0;text-align:center;font-size:11px;color:#6B5D4F">Pregunta ${i + 1} de ${QUESTIONS.length}</p>
      <div class="nv-bubble"><img src="${CECI_PHOTO}" alt="Ceci"><div><h2 id="qt">${esc(QUESTIONS[i])}</h2><p>${esc(HINTS[i] || "")}</p></div></div>
      <label class="l" for="ans">Su respuesta</label>
      <textarea id="ans" maxlength="4000" rows="7" aria-describedby="qt" placeholder="Escríbanlo como se lo contarían a una amiga…">${esc(a?.answer || "")}</textarea>
      <p class="ss" id="ss" aria-live="polite">${a ? "Guardado" + (who ? " · última edición: " + esc(who) : "") : "Se guarda solo. Pueden seguir desde otro teléfono."}</p>
      <div class="acts">${i > 0 ? `<button class="nv-btn" type="button" id="prev">Anterior</button>` : ""}<button class="nv-btn solid" type="button" id="next">${i === QUESTIONS.length - 1 ? "Revisar y enviar" : "Seguir"}</button></div>
    </div>`, { title: "Su historia", view: "historia" });
  const ta = $("#ans"); let timer, dirty = false, inflight = null;
  const doSave = async () => {
    dirty = false;
    $("#ss").textContent = "Guardando…";
    const { data, error } = await sb.from("pwe_questionnaire")
      .upsert({ wedding_id: w.id, question_id: i + 1, answer: ta.value }, { onConflict: "wedding_id,question_id" }).select().single();
    if (error) { dirty = true; $("#ss").textContent = "No se pudo guardar: " + errText(error); return false; }
    state.answers[i + 1] = data; $("#ss").textContent = "Guardado";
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
  ta.focus({ preventScroll: true });
}

function viewQReview() {
  const w = state.wedding;
  const missing = QUESTIONS.filter((_, i) => !state.answers[i + 1]?.answer?.trim()).length;
  page(`<div class="nv-pad"><h1 class="nv-h1">Revisar y enviar</h1><p class="nv-lead">${missing ? (missing > 1 ? `Faltan ${missing} respuestas.` : "Falta 1 respuesta.") : "Todo listo para enviársela a Ceci."}</p></div>
    <div class="nv-card"><dl class="nv-review" style="margin:-22px 0 0">${QUESTIONS.map((q, i) => {
      const v = state.answers[i + 1]?.answer?.trim();
      return `<dt>${esc(q)} <button class="nv-ghost" type="button" data-q="${i}">Editar</button></dt>${v ? `<dd>${esc(v)}</dd>` : `<dd class="empty">Falta responder</dd>`}`;
    }).join("")}</dl></div>
    <div id="qmsg" role="alert" style="margin:0 24px"></div>
    <div style="margin:24px 24px 0"><button class="nv-btn solid block" type="button" id="send" ${missing ? "disabled" : ""}>Enviársela a Ceci</button></div>`, { title: "Su historia", view: "historia" });
  $$("[data-q]").forEach((b) => (b.onclick = () => { qIndex = +b.dataset.q; viewQuestionnaire(); }));
  $("#send").onclick = async (ev) => {
    ev.target.disabled = true;
    const { error } = await sb.rpc("pwe_submit_questionnaire", { wid: w.id });
    if (error) { $("#qmsg").innerHTML = `<p class="msg err">${esc(errText(error))}</p>`; ev.target.disabled = false; return; }
    await loadAll(); qIndex = 0; track("vip_historia_enviada");
    page(`<div class="nv-thanks"><img src="${CECI_PHOTO}" alt="Ceci"><h1>Gracias por contarme su historia.</h1>
      <p>La voy a leer con calma. Con esto empiezo a imaginar su música, y muy pronto les presento su repertorio.</p>
      <p style="font-style:italic;color:#7A5C34;font-size:22px;margin-top:14px">Ceci</p>
      <a class="nv-btn solid block" style="margin-top:32px" href="#inicio">Volver a su espacio</a></div>`, { title: "Su historia", view: "historia" });
  };
}

// ---------- Ficha para la wedding planner (sin honorarios)
async function renderFicha(box) {
  const w = state.wedding;
  box.innerHTML = nvLoader("Un momento…");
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
  box.innerHTML = `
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
    route();
  };
  $("#sh-pdf").onclick = () => window.print();
  ["sh-wa", "sh-mail", "sh-pdf"].forEach((id) => $("#" + id)?.addEventListener("click", () => { try { window.gtag && window.gtag("event", "vip_ficha_share", { via: id }); } catch (x) {} }));
}

// ---------- Landing Novias de Ceci: lo que vive una pareja de Ceci (y por qué conviene reservar)
const BOOK_URL = "../booking/?utm_source=novias_vip&utm_medium=web&utm_campaign=fomo";
const WA_URL = "https://wa.me/595985689454?text=" + encodeURIComponent("¡Hola Ceci! Vi Novias de Ceci y quiero consultar disponibilidad para mi boda.");
function track(name, extra = {}) { try { window.gtag && window.gtag("event", name, extra); } catch (e) {} }

async function seasonCount(el) {
  if (!el) return;
  try {
    const { data, error } = await sb.rpc("pwe_season_count", { p_year: 2027 });
    if (error || !(data > 2)) return;
    el.innerHTML = `<b>Ya son ${data} parejas</b> en la temporada 2027.`;
    el.hidden = false;
  } catch (e) {}
}

function renderVipLanding({ notEnabledEmail = "", inviteError = "" } = {}) {
  const lock = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
  app.innerHTML = `
  <div class="vip">
    <header class="vip-top"><a class="brand" href="../">El Violín de Ceci</a><a class="link-plain" href="../">← Volver a la web</a></header>
    <section class="vip-hero">
      <div class="vip-hero-art" role="img" aria-label="Novios bajo el velo, a punto de besarse, el día de su boda"><a class="photo-credit" href="https://www.instagram.com/javiverafotografia/" target="_blank" rel="noopener">Foto: @javiverafotografia</a></div>
      <div class="vip-hero-copy">
        <p class="eyebrow">Novias de Ceci · Temporada 2027 · Por consulta</p>
        <h1>Después de más de 200 bodas, elegimos menos.</h1>
        <p class="lead">Desde 2027, Ceci acompaña pocas bodas por temporada. Para que la suya se escuche como ninguna otra.</p>
        ${notEnabledEmail ? `<p class="msg" role="status">Ingresaste como <b>${esc(notEnabledEmail)}</b>. Este espacio se habilita al reservar: si ya reservaste, pedile a Ceci que active tu acceso.</p>` : ""}
        ${inviteError ? `<p class="msg err" role="alert">${esc(inviteError)}</p>` : ""}
        <div class="vip-ctas">
          <a class="btn" href="${BOOK_URL}" data-track="vip_cta_reservar">Consultar disponibilidad</a>
          <a class="link-plain vip-wa" href="${WA_URL}" target="_blank" rel="noopener" data-track="vip_cta_whatsapp">o escribile a Ceci por WhatsApp</a>
        </div>
        <p class="vip-scarcity">Ceci toca en una sola boda por día. Cuando una fecha se reserva, deja de estar disponible.</p>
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
      <p class="eyebrow">Adentro de Novias de Ceci</p>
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
          <p>“Nos comprometimos, ¿y ahora qué?”: la guía de Ceci para organizar la boda paso a paso, incluida para las parejas Novios de Ceci.</p>
        </article>
      </div>
    </section>

    <section class="vip-proof">
      <div class="vip-stats"><div><b>+200</b><span>bodas</span></div><div><b>22</b><span>años de violín</span></div><div><b>1</b><span>boda por día</span></div></div>
      <blockquote>“Desde la primera reunión entendimos que Ceci no solo tocaba el violín. Diseñó la experiencia completa.”<cite>Sofía &amp; Martín</cite></blockquote>
      <blockquote>“El momento de la entrada fue simplemente inolvidable. Se sintió elegante, íntimo y profundamente nuestro.”<cite>Mariana &amp; Felipe</cite></blockquote>
    </section>

    <section class="vip-final">
      <h2>Tu lugar en Novias de Ceci empieza con tu fecha.</h2>
      <p>Consultá si tu día está libre y recibí una propuesta a medida.</p>
      <div class="vip-ctas center"><a class="btn" href="${BOOK_URL}" data-track="vip_cta_reservar_final">Consultar disponibilidad</a>
        <a class="btn ghost" href="${WA_URL}" target="_blank" rel="noopener" data-track="vip_cta_whatsapp_final">Escribir a Ceci</a></div>
      <p class="vip-orpheo">¿Tu fecha ya no está disponible? Conocé <a href="https://wa.me/595985689454?text=${encodeURIComponent("¡Hola! Quiero conocer Orpheo, el equipo de violinistas de Ceci, para mi boda.")}" target="_blank" rel="noopener" data-track="vip_cta_orpheo">Orpheo</a>, el equipo de violinistas formado por Ceci.</p>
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
  if (em) em.onclick = () => renderLogin(app, { title: "Novias de Ceci", lead: "Ingresá con el correo que le diste a Ceci.", redirect: location.origin + location.pathname, adminLink: "./admin/" });
  const out = $("#vip-out");
  if (out) out.onclick = () => sb.auth.signOut();
}

// ---------- Ceci entrando al portal: elegir modo, y aviso cuando mira el espacio de una pareja
function adminChooser(all) {
  const today = new Date().toISOString().slice(0, 10);
  const next = all.filter((w) => (w.wedding_at || "").slice(0, 10) >= today);
  const opts = (next.length ? next : all).map((w) => `<option value="${w.id}">${esc(w.partner1)} y ${esc(w.partner2)} · ${esc(fmtShort(w.wedding_at, w.time_zone))}</option>`).join("");
  app.innerHTML = `<div class="adm-pick"><div class="adm-card">
    <p class="eyebrow">Entraste como Ceci</p><h1>¿Cómo querés entrar?</h1>
    <a class="adm-opt main" href="./admin/"><b>Modo admin</b><span>Panel de Ceci: bodas, contratos, presupuestos y catálogo.</span></a>
    <div class="adm-opt"><b>Modo novios</b><span>Mirá el espacio de una pareja tal como lo ven ellos.</span>
      <div class="adm-row"><label class="sr" for="adm-w">Pareja</label><select id="adm-w">${opts}</select><button class="btn" id="adm-go" type="button">Ver</button></div></div>
    <a class="adm-opt" href="?ver=landing"><b>Página de Novias de Ceci</b><span>Lo que ve una pareja nueva antes de entrar.</span></a>
    <p class="adm-foot"><button class="nv-ghost" id="adm-out" type="button">Salir</button></p></div></div>`;
  $("#adm-go").onclick = () => { location.href = `?ver=${encodeURIComponent($("#adm-w").value)}`; };
  $("#adm-out").onclick = () => sb.auth.signOut().then(() => location.reload());
}
function adminBanner(who, text) {
  if (document.querySelector(".adm-bar")) return;
  const b = document.createElement("div");
  b.className = "adm-bar"; b.setAttribute("role", "note");
  b.innerHTML = `<span>${esc(text || `Modo novios · Estás viendo a ${who} como lo ven ellos. Lo que cambies se guarda en su boda.`)}</span><span class="adm-links"><a href="./">Cambiar</a><a href="./admin/">Volver al panel</a></span>`;
  document.body.prepend(b); document.body.classList.add("has-adm-bar");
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
