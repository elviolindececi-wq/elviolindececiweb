// El Violín de Ceci · Private Wedding Experience · núcleo compartido
import { createClient } from "./vendor/supabase-2.49.4.esm.js";

export const SUPABASE_URL = "https://otpuehfoxrlhjskncebz.supabase.co";
export const SUPABASE_KEY = "sb_publishable_lSkLpUm7iNYkW0iuf-8u2g_oCL1ya9t"; // clave pública: la seguridad la dan las reglas (RLS)

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
});

export const QUESTIONS = [
  "¿Cómo se conocieron?",
  "¿Qué canción representa su historia de amor?",
  "¿Cuál es su recuerdo favorito juntos?",
  "¿Qué quieren sentir cuando se encuentren en el altar?",
  "¿Qué canción les recuerda a sus familias?",
  "¿Qué les gustaría que sus invitados recuerden de su boda?",
  "¿Hay algún momento o persona a quien quieran homenajear?",
  "Si su historia fuera una película, ¿cómo sonaría?",
];

export const PACKAGES = { signature: "Signature", ensemble: "Ensemble" };
export const STATUS = { pending: "Pendiente de confirmación", confirmed: "Reserva confirmada", cancelled: "Cancelada", completed: "Boda realizada" };
export const SERVICES = {
  previa: "Previa", ceremonia_religiosa: "Ceremonia religiosa", ceremonia_civil: "Ceremonia civil",
  cocktail: "Cocktail", cena: "Cena", primer_baile: "Primer baile", momento_wow: "Momento WOW",
};
export const BENEFITS = { dedicatoria: "Dedicatoria personal de Ceci", video_privado: "Video musical privado", presentacion_repertorio: "Presentación personalizada del repertorio" };

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const paras = (t) => String(t || "").split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");

export function fmtDate(iso, tz, withTime = false) {
  if (!iso) return "";
  const o = { day: "numeric", month: "long", year: "numeric", timeZone: tz || "America/Asuncion" };
  if (withTime) Object.assign(o, { hour: "2-digit", minute: "2-digit" });
  return new Intl.DateTimeFormat("es-PY", o).format(new Date(iso));
}
export function fmtShort(iso, tz) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("es-PY", { day: "2-digit", month: "2-digit", year: "2-digit", timeZone: tz || "America/Asuncion" }).format(new Date(iso));
}
// Días de calendario hasta la boda, contados en la zona horaria del evento.
export function daysUntil(iso, tz) {
  const day = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: tz || "America/Asuncion" }).format(d);
  const a = new Date(day(new Date()) + "T00:00:00Z"), b = new Date(day(new Date(iso)) + "T00:00:00Z");
  return Math.round((b - a) / 86400000);
}
// Convierte fecha + hora locales de una zona IANA a ISO UTC.
export function zonedToIso(date, time, tz) {
  const [y, m, d] = date.split("-").map(Number), [hh, mm] = (time || "00:00").split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
  const asTz = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return new Date(guess - (asTz - guess)).toISOString();
}
export function isoToZoned(iso, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

export function errText(e) {
  const m = e?.message || String(e || "Error");
  if (/Failed to fetch|NetworkError/i.test(m)) return "No hay conexión. Revisá internet y probá de nuevo.";
  if (/rate limit/i.test(m)) return "Se pidieron demasiados correos seguidos. Esperá unos minutos y probá de nuevo.";
  if (/Token has expired|otp.*(expired|invalid)/i.test(m)) return "El código venció o no es correcto. Pedí uno nuevo.";
  return m;
}

export async function signedUrl(path, secs = 3600) {
  if (!path) return null;
  const { data, error } = await sb.storage.from("pwe-private").createSignedUrl(path, secs);
  return error ? null : data.signedUrl;
}

// Pantalla de acceso por correo (enlace mágico + código de 6 dígitos).
export function renderLogin(root, { title, lead, redirect, adminLink }) {
  root.innerHTML = `
  <div class="auth">
    <div class="auth-art" role="img" aria-label="Violín en una ceremonia de boda"><p>From the first note to forever.</p></div>
    <div class="auth-box">
      <a class="brand" href="../">El Violín de Ceci</a>
      <p class="eyebrow">Novias de Ceci · Private Wedding Experience</p>
      <h1>${esc(title)}</h1>
      <p class="lead">${esc(lead)}</p>
      <button class="btn google" type="button" id="g-login">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>
        Ingresar con Google</button>
      <p class="muted" style="margin:14px 0 0">Usá la misma cuenta de Gmail que le diste a Ceci.</p>
      <p style="margin:22px 0 0"><button class="link" type="button" id="show-email">¿No usás Gmail? Ingresá con tu correo</button></p>
      <form id="f-email" novalidate hidden style="margin-top:16px">
        <label class="f"><span>Tu correo</span><input type="email" id="email" autocomplete="email" required placeholder="nombre@correo.com"></label>
        <button class="btn ghost" type="submit">Recibir acceso por correo</button>
      </form>
      <form id="f-code" hidden novalidate>
        <p class="msg ok" id="sent"></p>
        <label class="f"><span>Código de 6 dígitos (opcional)</span><input type="text" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}"></label>
        <button class="btn" type="submit">Ingresar</button>
        <button class="link" type="button" id="again" style="margin-left:12px">Usar otro correo</button>
      </form>
      <div id="auth-msg" role="alert"></div>
      ${adminLink ? `<p class="team-link"><a href="${adminLink}">Acceso para Ceci y su equipo →</a></p>` : ""}
    </div>
  </div>`;
  const msg = (t, cls = "err") => ($("#auth-msg").innerHTML = t ? `<p class="msg ${cls}">${esc(t)}</p>` : "");
  let email = "";
  $("#g-login").onclick = async (ev) => {
    ev.currentTarget.disabled = true; msg("");
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirect, queryParams: { prompt: "select_account" } } });
    if (error) { ev.currentTarget.disabled = false; msg(/provider is not enabled|Unsupported provider/i.test(error.message) ? "El ingreso con Google todavía no está activado. Probá más tarde." : errText(error)); }
  };
  $("#show-email").onclick = () => { $("#f-email").hidden = false; $("#show-email").hidden = true; $("#email").focus(); };
  $("#f-email").onsubmit = async (ev) => {
    ev.preventDefault();
    email = $("#email").value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return msg("Escribí un correo válido.");
    const b = ev.submitter; b.disabled = true; b.textContent = "Enviando…"; msg("");
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, shouldCreateUser: true } });
    b.disabled = false; b.textContent = "Recibir acceso por correo";
    if (error) return msg(errText(error));
    $("#f-email").hidden = true; $("#f-code").hidden = false;
    $("#sent").textContent = `Te enviamos un correo a ${email}. Abrilo en este mismo dispositivo y tocá el enlace para entrar. Si el correo trae un código de 6 dígitos, también podés escribirlo acá.`;
    $("#code").focus();
  };
  $("#f-code").onsubmit = async (ev) => {
    ev.preventDefault();
    const token = $("#code").value.trim();
    if (!/^\d{6}$/.test(token)) return msg("El código tiene 6 números.");
    const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
    if (error) return msg(errText(error));
    location.reload();
  };
  $("#again").onclick = () => { $("#f-email").hidden = false; $("#f-code").hidden = true; msg(""); };
}

// Agendar una boda: enlace a Google Calendar (sin conectar cuentas) y archivo .ics para Apple / Outlook.
export function calendarLinks(w, { title, details = "", minutes } = {}) {
  const start = new Date(w.wedding_at), end = new Date(start.getTime() + (minutes || w.contract_minutes || 120) * 60000);
  const z = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const where = [w.venue, w.city].filter(Boolean).join(", ");
  const name = title || `Boda ${w.partner1} y ${w.partner2}`;
  const google = "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: name, dates: `${z(start)}/${z(end)}`, details, location: where, ctz: w.time_zone || "America/Asuncion" }).toString();
  const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (m) => "\\" + m);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//El Violin de Ceci//Bodas//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${w.id}@elviolindececi.com`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(start)}`, `DTEND:${z(end)}`, `SUMMARY:${esc(name)}`,
    where ? `LOCATION:${esc(where)}` : "", details ? `DESCRIPTION:${esc(details)}` : "",
    "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${esc(name)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
  const icsUrl = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const file = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".ics";
  return { google, icsUrl, file };
}
