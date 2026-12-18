// El Violín de Ceci · Private Wedding Experience · núcleo compartido
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";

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
export function renderLogin(root, { title, lead, redirect }) {
  root.innerHTML = `
  <div class="auth">
    <div class="auth-art" role="img" aria-label="Violín en una ceremonia de boda"><p>From the first note to forever.</p></div>
    <div class="auth-box">
      <a class="brand" href="../">El Violín de Ceci</a>
      <p class="eyebrow">Private Wedding Experience</p>
      <h1>${esc(title)}</h1>
      <p class="lead">${esc(lead)}</p>
      <form id="f-email" novalidate>
        <label class="f"><span>Tu correo</span><input type="email" id="email" autocomplete="email" required placeholder="nombre@correo.com"></label>
        <button class="btn" type="submit">Recibir acceso por correo</button>
      </form>
      <form id="f-code" hidden novalidate>
        <p class="msg ok" id="sent"></p>
        <label class="f"><span>Código de 6 dígitos (opcional)</span><input type="text" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}"></label>
        <button class="btn" type="submit">Ingresar</button>
        <button class="link" type="button" id="again" style="margin-left:12px">Usar otro correo</button>
      </form>
      <div id="auth-msg" role="alert"></div>
    </div>
  </div>`;
  const msg = (t, cls = "err") => ($("#auth-msg").innerHTML = t ? `<p class="msg ${cls}">${esc(t)}</p>` : "");
  let email = "";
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
