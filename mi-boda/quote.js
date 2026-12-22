// Presupuestos de El Violín de Ceci / Orpheo: catálogo, textos, totales y PDF (panel + propuesta pública).
// Estilo de la presentación "BODAS · El violín de Ceci": azul noche, cintas doradas, títulos con serif.
import * as WC from "./welcome-card.js?v=12";

export const QUOTE_URL = "https://elviolindececi.com/mi-boda/propuesta/?t=";
export const CECI_PHONE = "595985689454";
export const PHONES = "0985 689 454 / 0991 925 212";
export const EMAIL = "elviolindececi@gmail.com";
export const SERVICE_PRESETS = ["Previa", "Ceremonia religiosa", "Ceremonia civil", "Cóctel", "Cena", "Vals", "Momento WOW", "Traslado"];

// ---------- Catálogo 2026 (precios editables en cada presupuesto)
export const LINES = {
  esencial: { title: "Experiencia esencial", sub: "solo violín", tagline: "Elegancia íntima y sofisticada para una ceremonia delicada y profundamente personal." },
  signature: { title: "Experiencia signature", sub: "violín & piano", tagline: "Una ceremonia cinematográfica con profundidad sonora, elegancia y presencia escénica superior.", badge: "La más elegida" },
};
const INC = "Incluye 1 reunión virtual, sonido, asesoramiento y traslado.";
export const CATALOG = [
  { key: "es-estandar", line: "esencial", tier: "Estándar", scope: "Ceremonia religiosa o civil", amount: 2000000, detail: `Ambientación para 8 momentos de la ceremonia religiosa o 4 del civil. ${INC} Interpretado a una voz en violín con pista de acompañamiento.` },
  { key: "es-clasico", line: "esencial", tier: "Clásico", scope: "Ceremonia religiosa y civil", amount: 3500000, detail: `Ambientación para 8 momentos de la ceremonia religiosa y 4 del civil. ${INC} Interpretado a una voz en violín con pista de acompañamiento.` },
  { key: "es-premium", line: "esencial", tier: "Premium", scope: "Ceremonia religiosa, civil y ambientación en salón de eventos", amount: 4500000, detail: `Ambientación para 9 momentos de la ceremonia religiosa y 4 del civil. 60 min de musicalización en el salón de eventos y baile del vals. ${INC} Interpretado a una voz en violín con pista de acompañamiento.` },
  { key: "sg-estandar", line: "signature", tier: "Estándar", scope: "Ceremonia religiosa o civil", amount: 4500000, detail: `Ambientación para 9 momentos de la ceremonia religiosa o 4 del civil. ${INC} Interpretado a 1 violín + piano en vivo.` },
  { key: "sg-clasico", line: "signature", tier: "Clásico", scope: "Ceremonia religiosa y civil", amount: 6000000, detail: `Ambientación para 9 momentos de la ceremonia religiosa y 4 del civil. ${INC} Interpretado a 1 violín + piano en vivo.` },
  { key: "sg-premium", line: "signature", tier: "Premium", scope: "Ceremonia religiosa, civil y ambientación en salón de eventos", amount: 7500000, detail: `Ambientación para 9 momentos de la ceremonia religiosa y 4 del civil. 60 min de musicalización en el salón de eventos y baile del vals. ${INC} Las ceremonias y la ambientación son interpretadas a un violín + piano en vivo. El vals, a una voz en violín con pista de acompañamiento.` },
];
CATALOG.forEach((c) => (c.type = "boda"));
LINES.xv = { title: "Paquetes para tus XV", sub: "violín en vivo", tagline: "Una banda sonora pensada para la quinceañera: cada momento de la noche con su propia música." };
const INC_XV = "Incluye sonido, un operador técnico, una reunión y traslado. Repertorio de acuerdo a los gustos musicales del contratante.";
CATALOG.push(
  { type: "xv", key: "xv-clasico", line: "xv", tier: "Clásico", scope: "Baile del vals", amount: 2000000, detail: `Ambientación durante el baile del vals. ${INC_XV}` },
  { type: "xv", key: "xv-premium", line: "xv", tier: "Premium", scope: "Cena o recepción + vals", amount: 3500000, detail: `50 minutos de ambientación musical durante la cena o recepción + baile del vals. ${INC_XV}` },
);
export const EVENT_TYPES = { boda: "Boda", xv: "XV años", corporativo: "Corporativo", otro: "Otro evento" };
export const evType = (q) => (EVENT_TYPES[q?.event_type] ? q.event_type : "boda");
export const isWedding = (q) => evType(q) === "boda";
export const catalogFor = (type) => CATALOG.filter((c) => c.type === type);
// "la música de su boda" / "de tus XV" / "de su evento"
export const eventOf = (q) => ({ boda: "su boda", xv: "tus XV", corporativo: "su evento", otro: "su evento" })[evType(q)];
LINES.esencial.short = "Esencial · violín"; LINES.signature.short = "Signature · violín y piano"; LINES.xv.short = "XV · violín en vivo";
LINES.custom = { title: "Formato a medida", sub: "", tagline: "Un formato pensado especialmente para ustedes.", short: "A medida" };
// Línea de un paquete: código conocido (esencial, signature, xv, custom) o texto libre que escribe Ceci.
export const lineInfo = (ln) => LINES[ln] || { title: String(ln || "Experiencias"), sub: "", tagline: "", short: String(ln || "") };
export const optionLabel = (o) => `${lineInfo(o.line).title} · ${o.tier}`;

export const PROCESS_XV = [
  ["Contacto inicial", "Nos comunicamos con vos para conocer tus necesidades y presupuesto, y agendamos una reunión."],
  ["Reunión inicial", "Te escuchamos, te presentamos nuestro portafolio y te asesoramos para elegir los temas que mejor se adapten a tus gustos."],
  ["Contrato", "Cuando decidas los temas, te entregamos un contrato con todo lo acordado y las fechas de pago."],
  ["Día del evento", "Nos aseguramos de que todo salga según lo acordado, cuidando cada detalle. Vos solo disfrutás tu gran noche."],
  ["Post evento", "Después de la fiesta seguimos en contacto para asegurarnos de que hayan quedado felices."],
];
export const processFor = (q) => (evType(q) === "xv" ? PROCESS_XV : PROCESS);
export const PROCESS = [
  ["Contacto inicial", "Nos comunicamos con ustedes para conocer sus necesidades y agendamos una reunión."],
  ["Reunión inicial", "Los escuchamos, les presentamos el portafolio, cotizamos y los asesoramos para elegir los temas que mejor se adapten a sus gustos."],
  ["Contrato", "Cuando eligen los temas, les entregamos un contrato con todo lo acordado y las fechas de pago."],
  ["Día del evento", "Nos aseguramos de que todo salga según lo acordado, cuidando cada detalle. Ustedes solo disfrutan."],
  ["Post evento", "Después de la boda seguimos en contacto para asegurarnos de que hayan quedado felices."],
];
export const REPERTOIRE = [
  ["Entrada", ["Somewhere over the rainbow", "Enchanted to meet you", "Can’t help falling in love", "La vie en rose", "Perfect", "Memories", "Canon in D", "A thousand years", "Slipping through my fingers", "Marcha nupcial", "Beauty and the beast", "Mi corazón encantado", "Until I found you", "Here comes the bride"]],
  ["Anillos", ["Hasta mi final", "Por ti seré", "Ho hey", "You’re the best thing", "How long will I love you", "Your song"]],
  ["Firma de libro", ["Perfect", "Slipping through my fingers", "Memories", "The Swan", "No hay nadie más", "Latch", "Signed, sealed, delivered"]],
  ["Salidas", ["Viva la vida", "Hasta mi final", "Marcha nupcial", "A sky full of stars", "Uptown funk", "You’re the best thing", "Shut up and dance", "I gotta feeling", "Can’t stop the feeling", "Happy"]],
  ["Comunión", ["Ave María"]],
  ["Lectura", ["Hallelujah"]],
];
export const SOUND = [["Bose S1 Pro", "Altavoz portátil e inalámbrico diseñado para músicos y eventos en vivo.", 1], ["JBL 12BT", "Altavoz portátil con excelente calidad de sonido y conexión bluetooth.", 2], ["AKG plug inalámbrico", "Permite al artista desplazarse con libertad, sin cables.", 1]];
export const TESTIMONIALS = [
  ["Gracias Ceci, por tan memorable momento", "De verdad fue un sueño cumplido para Pao haber entrado con esa música al altar. El domingo pasado por fin se le cumplió y encima con tan espectacular interpretación.", "Fernando Correa"],
  ["Un sueño hecho realidad para mí entrar y escuchar el violín", "Todo parecía un sueño, Hallelujah Dios mío lo que fue también, todo fue excelente. Gracias a Ariel también, un capo en serio en todo momento. ¡Amo este equipo! Espero con ansias volver a escucharte tocar en algún lugar del mundo. Gracias Ceci ❤️", "Paola Prieto"],
  ["Hiciste de nuestra ceremonia tan emotiva con las canciones perfectas", "Increíble tu talento, hiciste de nuestra ceremonia tan emotiva con las canciones perfectas, ¡de verdad nos hiciste llorar de emoción! Lucas y yo estamos demasiado contentos.", "Emily Verdejo"],
];

// ---------- Formatos y totales
export const fmtMoney = (n, cur = "PYG") => new Intl.NumberFormat("es-PY", { style: "currency", currency: cur, maximumFractionDigits: cur === "PYG" ? 0 : 2 }).format(Number(n) || 0);
export const fmtDay = (d) => (d ? new Intl.DateTimeFormat("es-PY", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z")) : "");
export const isTeam = (q) => q?.violinist === "equipo";
export const playerName = (q) => (isTeam(q) ? (q.violinist_name || "nuestra violinista") : "Ceci");
export const couple = (q) => (q && q.event_type && q.event_type !== "boda" ? String(q.partner1 || "").trim() : [q.partner1, q.partner2].map((s) => String(s || "").trim()).filter(Boolean).join(" & "));
const strs = (a) => (Array.isArray(a) ? a : []).map((x) => String(x || "").trim()).filter(Boolean);
const incs = (a) => (Array.isArray(a) ? a : []).map((x) => ({ t: String(x?.t || "").trim(), on: x?.on !== false })).filter((x) => x.t);
const clean = (i) => {
  const instruments = strs(i.instruments), includes = incs(i.includes);
  let detail = String(i.detail || "").trim();
  if (!detail && (includes.length || instruments.length)) detail = [instruments.length ? instruments.join(" + ") + " en vivo" : "", ...includes.filter((x) => x.on).map((x) => x.t)].filter(Boolean).join(". ") + ".";
  return { kind: i.kind === "option" ? "option" : "item", key: i.key || "", line: i.line || "", tier: i.tier || "", label: String(i.label || "").trim(), scope: String(i.scope || "").trim(), detail, amount: Number(i.amount) || 0, featured: !!i.featured, instruments, includes };
};
export const optionsOf = (q) => (q.items || []).map(clean).filter((i) => i.kind === "option");
export function totals(q) {
  const items = (q.items || []).map(clean).filter((i) => i.kind === "item" && i.label);
  const subtotal = items.reduce((a, i) => a + i.amount, 0), discount = Math.min(Number(q.discount) || 0, subtotal), total = Math.max(subtotal - discount, 0);
  const deposit = Math.round(total * (Number(q.deposit_pct) || 0) / 100);
  return { items, subtotal, discount, total, deposit, balance: total - deposit };
}
export const depositOf = (amount, q) => Math.round((Number(amount) || 0) * (Number(q.deposit_pct) || 0) / 100);
export function daysLeft(validUntil) {
  if (!validUntil) return null;
  const today = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(new Date()) + "T12:00:00Z");
  return Math.round((new Date(validUntil + "T12:00:00Z") - today) / 86400000);
}

// ---------- Textos por defecto
export function defaultIntro(q) {
  const ty = evType(q);
  if (ty === "xv") return "La música es parte de la magia de una noche tan especial. Nuestro equipo de músicos profesionales crea una experiencia musical pensada para cada quinceañera, eligiendo canciones que la representen y acompañando cada momento de la celebración. Porque no se trata solo de tocar canciones, sino de darle a cada instante su propia banda sonora.";
  if (ty !== "boda") return "Hacemos que la música cree momentos inolvidables en cada evento. Con violín en vivo y un repertorio pensado para su marca y su público, acompañamos cada momento con la música justa, cuidando cada detalle de la producción.";
  return isTeam(q)
    ? "Somos Orpheo, una marca de El Violín de Ceci. Contamos con un equipo de músicos y un método que nos permite armar un setlist personalizado para cada pareja, para que la música cree momentos inolvidables en el día más importante de su vida."
    : "¡Hola! Me llamo Ceci y soy violinista profesional con más de 10 años de experiencia, creadora de contenidos y asesora musical para eventos sociales y corporativos. Contamos con un equipo de músicos y productos que nos permiten hacer el setlist personalizado para cada pareja.";
}
export const DEFAULT_NOTES = [
  "Para agendar la fecha se firma un contrato y se entrega una seña del 50% del paquete elegido.",
  "48 horas antes del evento se abona el monto restante.",
  "Las propuestas incluyen asesoramiento, equipos de sonido, un músico asignado para el día del evento, una reunión virtual y traslado. No incluyen ensayos.",
  "Este presupuesto tiene validez de 15 días y aplica para Asunción y Gran Asunción.",
].join("\n");
export const NOTES_XV = [
  "Para agendar la fecha se firma un contrato y se entrega una seña del 50% (no reembolsable).",
  "48 horas antes del evento se abona el monto restante.",
  "El servicio lo realiza un violinista profesional asignado por El Violín de Ceci, según la disponibilidad del equipo.",
  "La ambientación consiste en una presentación de violín en vivo ejecutada sobre pista.",
  "Este presupuesto tiene una validez de 15 días.",
].join("\n");
export const NOTES_CORP = [
  "Para agendar la fecha se firma un contrato y se entrega una seña del 50%.",
  "48 horas antes del evento se abona el monto restante.",
  "La propuesta incluye asesoramiento, equipos de sonido y traslado.",
  "Este presupuesto tiene validez de 15 días.",
].join("\n");
export const defaultNotes = (q) => ({ boda: DEFAULT_NOTES, xv: NOTES_XV, corporativo: NOTES_CORP, otro: NOTES_CORP })[evType(q)];
export const obsList = (q) => String(q.observations || "").split(/\n+/).map((s) => s.trim()).filter(Boolean);
export const notesList = (q) => String(q.notes || defaultNotes(q)).split(/\n+/).map((s) => s.replace(/^[•\-–·\s]+/, "").trim()).filter(Boolean);

export function includes(q) {
  const ty = evType(q);
  if (ty === "xv") return ["Violín en vivo sobre pista, con sonido de última generación y operador técnico.", "Repertorio elegido a tu gusto, momento por momento.", "Una reunión para diseñar la música de tu noche.", "Traslado incluido."];
  if (ty !== "boda") return ["Violín en vivo con sonido de última generación.", "Repertorio pensado para su marca y su público.", "Asesoramiento y traslado incluidos."];
  return isTeam(q) ? [
    "Música en vivo con una violinista de Orpheo, con el método de El Violín de Ceci.",
    "Espacio privado para armar su banda sonora, momento por momento.",
    "Sugerencias de protocolo para cada entrada y ficha musical para su wedding planner.",
  ] : [
    "Ceci en persona: toca en una sola boda por día.",
    "Novios de Ceci: su espacio privado para diseñar la banda sonora, canción por canción.",
    "Protocolo de cada entrada y ficha musical para su wedding planner.",
    "Carta de bienvenida y las piezas de “Hoy es el día” y “Ayer se casaron”.",
    "Regalo: la guía completa “Nos comprometimos, ¿y ahora qué?”.",
  ];
}

// ---------- WhatsApp
export function whatsappToCouple(q, phone) {
  const t = isTeam(q);
  const text = `Hola, ${couple(q)} 🤍

${evType(q) === "xv" ? `Te comparto la propuesta para la música de tus XV${q.event_date ? ` del ${fmtDay(q.event_date)}` : ""}. La preparamos especialmente para vos:` : `${t ? "Les comparto la propuesta de Orpheo" : "Les comparto la propuesta"} para la música de ${eventOf(q)}${q.event_date ? ` del ${fmtDay(q.event_date)}` : ""}. La preparé especialmente para ustedes:`}

${QUOTE_URL}${q.token}

${!t && isWedding(q) ? "Adentro también pueden ver cómo se vive la experiencia Novios de Ceci. " : ""}Cualquier duda, estoy acá.

Con cariño,
${t ? `${playerName(q)} · Orpheo` : "Ceci"}`;
  const n = WC.waNumber(phone);
  return { text, url: n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : "" };
}
export function whatsappReserve(q, option = null) {
  const what = option ? ` y elegimos la ${optionLabel(option)}` : "";
  const who = isWedding(q) ? `Somos ${couple(q)}` : `Soy ${q.partner1 || ""}`.trim();
  const text = `¡Hola Ceci! ${who}. Vimos la propuesta${q.event_date ? ` para el ${fmtDay(q.event_date)}` : ""}${what}. Queremos reservar la fecha 🤍`;
  return `https://wa.me/${CECI_PHONE}?text=${encodeURIComponent(text)}`;
}
export function whatsappAsk(q) {
  return `https://wa.me/${CECI_PHONE}?text=${encodeURIComponent(`¡Hola Ceci! ${isWedding(q) ? `Somos ${couple(q)}` : `Soy ${q.partner1 || ""}`}. Vimos la propuesta y tenemos una consulta:`)}`;
}

// ---------- PDF: réplica de la presentación de Ceci (16:9, fondos y tipografías del deck)
async function imgData(src, w, h, round = false, png = false) {
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = ko; i.src = src; });
    w = w || img.width; h = h || img.height;
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    if (round) { x.beginPath(); x.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2); x.clip(); }
    const s = Math.max(w / img.width, h / img.height); x.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / (round ? 4 : 2), img.width * s, img.height * s);
    return { data: c.toDataURL(round || png ? "image/png" : "image/jpeg", 0.86), w: img.width, h: img.height };
  } catch (e) { return null; }
}
const DECK_FONTS = { serif: "Unna-Regular.ttf", serifI: "Unna-Italic.ttf", serifB: "Unna-Bold.ttf", sans: "Raleway-Regular.ttf", sansB: "Raleway-Bold.ttf", sansI: "Raleway-Italic.ttf" };
const deckFontBin = {};
async function loadDeckFonts(base) {
  await Promise.all(Object.values(DECK_FONTS).map(async (f) => { if (!deckFontBin[f]) deckFontBin[f] = await fetch(base + "fonts/" + f).then((r) => { if (!r.ok) throw new Error("font"); return r.arrayBuffer(); }); }));
}
const B64 = (buf) => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };

export async function quotePdf(q, { url, base = new URL("./", import.meta.url).href } = {}) {
  await WC.loadDeps(); await loadDeckFonts(base);
  const { jsPDF } = window.jspdf, W = 720, H = 405;
  const doc = new jsPDF({ unit: "pt", format: [W, H], orientation: "landscape", compress: true, putOnlyUsedFonts: true });
  for (const [k, f] of Object.entries(DECK_FONTS)) { doc.addFileToVFS(f, B64(deckFontBin[f])); doc.addFont(f, "deck-" + k, "normal"); }
  const C = { ink: "#FFFFFF", soft: "#EEF0F3", gold: "#E2B871", muted: "#B4BCC7" };
  const team = isTeam(q), ty = evType(q), wed = ty === "boda", xv = ty === "xv", cur = q.currency || "PYG", opts = optionsOf(q), t = totals(q);
  const ustedes = xv ? "vos" : "ustedes";
  doc.setProperties({ title: `Propuesta musical · ${couple(q)}`, author: team && wed ? "Orpheo · El Violín de Ceci" : "El Violín de Ceci", creator: "Panel de Ceci" });
  const IMG = base + "img/propuesta/", cache = {};
  const pic = async (f, o = {}) => (cache[f + JSON.stringify(o)] ||= await imgData(IMG + f, o.w, o.h, o.round, o.png));
  const font = (f, pt, color = C.ink) => { doc.setFont("deck-" + f, "normal"); doc.setFontSize(pt); doc.setTextColor(color); };
  let first = true;
  const page = async (bg) => { if (!first) doc.addPage(); first = false; const b = await pic(bg); if (b) doc.addImage(b.data, "JPEG", 0, 0, W, H, bg, "FAST"); else { doc.setFillColor("#0C1520"); doc.rect(0, 0, W, H, "F"); } };
  const T = (s, x, y, f, pt, color, o = {}) => { font(f, pt, color); doc.text(s, x, y, o); };
  // Título como en el deck: serif blanco centrado + subrayado dorado del ancho del título
  const title = (s, y, sub = "", cx = W / 2) => {
    font("serif", 27); const w = doc.getTextWidth(s); font("serif", 15); const ws = sub ? doc.getTextWidth(" " + sub) : 0;
    const x = cx - (w + ws) / 2; T(s, x, y, "serif", 27, C.ink); if (sub) T(" " + sub, x + w, y, "serif", 15, C.gold);
    doc.setDrawColor(C.gold); doc.setLineWidth(0.8); doc.line(cx - (w + ws) / 2 - 6, y + 9, cx + (w + ws) / 2 + 6, y + 9);
  };
  const para = (s, x, y, maxW, pt = 9.5, color = C.ink, align = "center", lh = 1.45, f = "sans") => { font(f, pt, color); const l = doc.splitTextToSize(s, maxW); doc.text(l, x, y, { align, lineHeightFactor: lh }); return y + l.length * pt * lh; };
  const mono = (x, y, w, color) => { const sx = w / WC.MONO_W, toks = WC.MONO_D.match(/[MLCZ]|-?\d*\.?\d+/g); let i = 0, cmd = ""; const out = []; const P = () => [x + +toks[i++] * sx, y + +toks[i++] * sx];
    while (i < toks.length) { if (/[MLCZ]/.test(toks[i])) cmd = toks[i++]; if (cmd === "M") out.push({ op: "m", c: P() }); else if (cmd === "L") out.push({ op: "l", c: P() }); else if (cmd === "C") out.push({ op: "c", c: [...P(), ...P(), ...P()] }); else if (cmd === "Z") { out.push({ op: "h", c: [] }); cmd = ""; } }
    doc.setFillColor(color); doc.path(out); doc.fillEvenOdd(); };

  // 1 · Portada (logo centrado como el deck + para quién es)
  await page("bg01.jpg");
  if (team && wed) { T("Orpheo", W / 2, 168, "serif", 34, C.gold, { align: "center" }); T("UNA MARCA DE EL VIOLÍN DE CECI", W / 2, 186, "sans", 7.5, C.gold, { align: "center", charSpace: 2 }); }
  else { mono(W / 2 - 34, 92, 68, C.ink); T("El violín de Ceci", W / 2, 186, "serif", 19, C.gold, { align: "center" }); T("PRODUCCIONES", W / 2, 199, "sans", 6.5, C.gold, { align: "center", charSpace: 2.4 }); }
  T(xv ? "Propuesta musical para los XV de" : "Propuesta musical para", W / 2, 262, "sans", 8.5, C.muted, { align: "center" });
  T(couple(q) || " ", W / 2, 292, "serifI", 26, C.ink, { align: "center" });
  const meta = [q.event_date && fmtDay(q.event_date), q.venue, q.city].filter(Boolean).join("  ·  ");
  if (meta) T(meta, W / 2, 314, "sans", 9, C.muted, { align: "center" });

  // 2 · Frase de marca
  await page("bg02.jpg");
  { const l3 = wed ? "día más importante de tu vida." : xv ? "noche más especial de tus XV." : "momento clave de tu evento.";
    const a = "Momentos Inolvidables", b = wed ? " en el" : xv ? " en la" : " en el";
    T("Hacemos que la música cree", W / 2, 178, "serif", 24, C.ink, { align: "center" });
    font("serif", 24); const wa = doc.getTextWidth(a), wb = doc.getTextWidth(b), x = W / 2 - (wa + wb) / 2;
    T(a, x, 206, "serif", 24, C.gold); T(b, x + wa, 206, "serif", 24, C.ink);
    T(l3, W / 2, 234, "serif", 24, C.ink, { align: "center" }); font("serif", 24); const w3 = doc.getTextWidth(l3);
    doc.setDrawColor(C.gold); doc.setLineWidth(1); doc.line(W / 2 - w3 / 2 + 30, 246, W / 2 + w3 / 2 - 30, 246); }

  // 3 · Propuesta de valor (foto circular a la izquierda, texto centrado a la derecha)
  await page("bg03.jpg");
  { const ph = !team && wed ? await pic("ceci-violin.jpg", { w: 520, h: 520, round: true }) : null, cx = ph ? 470 : W / 2, mw = ph ? 250 : 420;
    if (ph) { doc.addImage(ph.data, "PNG", 92, 92, 196, 196); }
    title("Propuesta de valor", 112, "", cx);
    para(q.intro || defaultIntro(q), cx, 148, mw, 10, C.ink, "center", 1.5); }

  // 4 · Proceso: línea ondulada dorada con hitos arriba y abajo, como el deck
  await page("bg04.jpg");
  { title("Nuestro proceso de trabajo", 62);
    const steps = processFor(q), x0 = 120, x1 = 600, top = 170, bot = 262, n = steps.length, dx = (x1 - x0) / (n - 1);
    const pts = steps.map((_, i) => [x0 + dx * i, i % 2 ? bot : top]);
    doc.setDrawColor(C.gold); doc.setLineWidth(1);
    const segs = []; for (let i = 1; i < n; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], k = dx * 0.5; segs.push([k, 0, bx - ax - k, by - ay, bx - ax, by - ay]); }
    doc.lines([[-dx * 0.5, 0, -dx * 0.3, 40, -dx * 0.75, 60], ], pts[0][0], pts[0][1], [1, 1], "S");
    doc.lines(segs, pts[0][0], pts[0][1], [1, 1], "S");
    doc.lines([[dx * 0.5, 0, dx * 0.3, -40, dx * 0.75, -60]], pts[n - 1][0], pts[n - 1][1], [1, 1], "S");
    steps.forEach(([h, d], i) => { const [x, y] = pts[i], up = i % 2 === 0; doc.setFillColor(C.gold); doc.circle(x, y, 5.5, "F");
      const ty0 = up ? y - 74 : y + 22; T(h.toUpperCase(), x, ty0, "sansB", 7.5, C.gold, { align: "center" }); para(d, x, ty0 + 12, 124, 8.4, C.ink, "center", 1.35); }); }

  // 5 · Repertorio (solo bodas)
  if (wed) {
    await page("bg06.jpg"); title("Catálogo de repertorio", 62);
    T("Los temas son solo referenciales: el repertorio final se arma con ustedes.", W / 2, 88, "sans", 9, C.soft, { align: "center" });
    const cols = [[REPERTOIRE[0]], [REPERTOIRE[1], ...REPERTOIRE.slice(4)], [REPERTOIRE[2]], [REPERTOIRE[3]]], cx = [120, 290, 450, 600];
    cols.forEach((list, ci) => { let y = 122; for (const [m, songs] of list) { T(m, cx[ci] - 40, y, "serif", 15, C.gold); y += 17; font("sans", 8.8, C.ink); for (const s of songs) { doc.setFillColor(C.ink); doc.circle(cx[ci] - 36, y - 2.8, 1.1, "F"); doc.text(s, cx[ci] - 30, y); y += 12; } y += 14; } });
  }

  // 6 · Sonido
  await page("bg07.jpg");
  { title("Sonido de última generación", 62); T("Para una excelente cobertura, tanto en interiores como al aire libre.", W / 2, 90, "sans", 9.5, C.soft, { align: "center" });
    const files = ["p-bose.png", "p-jbl.png", "p-akg.png"], xs = [180, 360, 540];
    for (let i = 0; i < 3; i++) { const [n, d, c] = SOUND[i] || []; if (!n) continue; const im = await pic(files[i], { png: true });
      if (im) { const h = 100, w = Math.min(130, h * im.w / im.h), hh = w * im.h / im.w; doc.addImage(im.data, "PNG", xs[i] - w / 2, 205 - hh, w, hh, files[i], "FAST"); }
      T(n, xs[i], 232, "sansB", 10, C.ink, { align: "center" }); const y = para(d, xs[i], 249, 150, 9, C.soft); T(`Cantidad: ${c}`, xs[i], y + 2, "sans", 9, C.soft, { align: "center" }); } }

  // 7 · Experiencias (una página por línea, columnas como el deck)
  const lines = [...new Set(opts.map((o) => o.line))];
  for (const ln of lines) {
    await page("bg08.jpg"); const L = lineInfo(ln);
    if (L.badge) { const m = await pic("medal.png", { png: true }); if (m) doc.addImage(m.data, "PNG", 630, 6, 72, 72 * m.h / m.w, "medal", "FAST"); }
    title(L.title, 62, L.sub ? `(${L.sub})` : "");
    if (L.tagline) para(L.tagline, W / 2, 92, 560, 10, C.soft);
    const list = opts.filter((o) => o.line === ln), cw = 600 / Math.max(list.length, 1);
    list.forEach((o, i) => { const cx = 60 + cw * i + cw / 2, mw = Math.min(cw - 30, 190);
      if (o.featured) { T(`RECOMENDADA PARA ${ustedes.toUpperCase()}`, cx, 132, "sansB", 6.5, C.gold, { align: "center", charSpace: 1.2 }); }
      T(o.tier || o.label, cx, 154, "serif", 19, C.gold, { align: "center" });
      if (o.featured) { font("serif", 19); const w = doc.getTextWidth(o.tier || o.label); doc.setDrawColor(C.gold); doc.setLineWidth(0.7); doc.line(cx - w / 2, 160, cx + w / 2, 160); }
      const y = para(o.scope, cx, 180, mw, 9.2, C.ink, "center", 1.35, "sansB");
      o._b = para(o.detail, cx, y + 6, mw, 8.8, C.soft, "center", 1.45); });
    const py = Math.min(322, Math.max(...list.map((o) => o._b)) + 34);
    list.forEach((o, i) => { const cx = 60 + cw * i + cw / 2;
      T(fmtMoney(o.amount, cur), cx, py, "serif", 15, C.gold, { align: "center" });
      if (q.deposit_pct) T(`Seña ${q.deposit_pct}%: ${fmtMoney(depositOf(o.amount, q), cur)}`, cx, py + 15, "serif", 10, C.soft, { align: "center" });
      if (url) { font("sansB", 7.5, C.ink); const s = "Elegir esta experiencia →", w = doc.getTextWidth(s); doc.textWithLink(s, cx - w / 2, py + 36, { url: whatsappReserve(q, o) }); } });
  }

  // 8 · Propuesta a medida (conceptos que suman)
  if (t.items.length) {
    await page("bg03.jpg"); title(opts.length ? `${xv ? "Tu" : "Su"} propuesta a medida` : `${xv ? "Tu" : "Su"} propuesta`, 62);
    let y = 112; const x1 = 170, x2 = 550;
    T("CONCEPTO", x1, y, "sansB", 7, C.gold, { charSpace: 1.2 }); T("INVERSIÓN", x2, y, "sansB", 7, C.gold, { align: "right", charSpace: 1.2 }); y += 7; doc.setDrawColor(C.gold); doc.setLineWidth(0.6); doc.line(x1, y, x2, y); y += 20;
    for (const it of t.items) { T(it.label, x1, y, "serif", 14); T(fmtMoney(it.amount, cur), x2, y, "serif", 13, C.ink, { align: "right" });
      if (it.detail) { y = para(it.detail, x1, y + 13, 260, 9, C.soft, "left", 1.35) - 4; } y += 10; doc.setDrawColor("#3A4656"); doc.setLineWidth(0.4); doc.line(x1, y, x2, y); y += 20; }
    const row = (l, v, f, pt, c) => { T(l, x2 - 200, y, f, pt, c); T(v, x2, y, f, pt, c, { align: "right" }); y += pt + 7; };
    if (t.discount) { row("Subtotal", fmtMoney(t.subtotal, cur), "serif", 12, C.muted); row("Descuento", "− " + fmtMoney(t.discount, cur), "serif", 12, C.muted); }
    row("Total", fmtMoney(t.total, cur), "serif", 20, C.gold);
    if (q.deposit_pct) { row(`Seña para reservar (${q.deposit_pct}%)`, fmtMoney(t.deposit, cur), "serif", 12, C.ink); row("Saldo", fmtMoney(t.balance, cur), "serif", 12, C.muted); }
  }

  // 9 · Importante
  await page("bg10.jpg");
  { title("Importante", 62); let y = 112; const notes = notesList(q); if (q.valid_until) notes.push(`Esta propuesta es válida hasta el ${fmtDay(q.valid_until)}.`);
    for (const n of notes) { doc.setFillColor(C.ink); doc.circle(82, y - 3, 1.6, "F"); y = para(n, 92, y, 540, 10, C.ink, "left", 1.4) + 6; }
    if (wed && !team) { y += 14; T("Lo que incluye ser Novios de Ceci", 82, y, "serifI", 15, C.gold); y += 20;
      for (const n of includes(q)) { doc.setFillColor(C.gold); doc.circle(84, y - 3, 1.4, "F"); y = para(n, 92, y, 540, 9.5, C.soft, "left", 1.35) + 4; } }
    if (obsList(q).length) { y += 14; T("Observaciones", 82, y, "serifI", 15, C.gold); y += 20;
      for (const o of obsList(q)) y = para(o, 82, y, 550, 10, C.ink, "left", 1.4) + 5; } }

  // 10 · Testimonios (fotos en blanco y negro alternadas, como el deck)
  await page("bg11.jpg");
  { title("Testimonio de clientes", 52);
    const L = [["t1.png", 70, 82, "left"], ["t2.png", 560, 172, "right"], ["t3.png", 70, 262, "left"]];
    for (let i = 0; i < 3; i++) { const [h, p, n] = TESTIMONIALS[i] || []; if (!h) continue; const [f, px, y, side] = L[i]; const im = await pic(f, { png: true });
      if (im) { const hh = 82, w = hh * im.w / im.h; doc.addImage(im.data, "PNG", side === "left" ? px : px + 60 - w, y, w, hh, f, "FAST"); }
      const tx = side === "left" ? 170 : 150, mw = 380;
      T(`“${h}”`, tx, y + 16, "sansB", 9.5, C.ink); const yy = para(p, tx, y + 30, mw, 8.6, C.soft, "left", 1.35, "sansI"); T(`—  ${n}`, tx + mw, yy + 2, "sansI", 8.5, C.muted, { align: "right" }); } }

  // 11 · Cierre
  await page("bg12.jpg");
  { T(xv ? "¿Querés escucharme en vivo?" : wed ? "¿Qué nivel de experiencia" : "¿Hacemos inolvidable", 380, 150, "sansB", 22, C.gold, { align: "center" });
    T(xv ? "" : wed ? "desean crear?" : "su evento?", 380, 178, "sansB", 22, C.gold, { align: "center" });
    const items = [["WhatsApp", PHONES], ["Instagram", "@elviolindececi"], ["Correo", EMAIL]]; let y = 226;
    for (const [k, v] of items) { doc.setDrawColor(C.gold); doc.setLineWidth(0.8); doc.circle(312, y - 3, 6, "S"); T(k[0], 312, y, "sansB", 6.5, C.gold, { align: "center" }); T(v, 326, y, "serif", 13, C.ink); y += 22; }
    if (url) { y += 12; font("sansB", 9, C.gold); doc.textWithLink("Ver la propuesta online →", 306, y, { url }); y += 18; doc.textWithLink("Reservar la fecha por WhatsApp →", 306, y, { url: whatsappReserve(q) }); }
    if (q.valid_until) T(`Propuesta válida hasta el ${fmtDay(q.valid_until)}.`, 306, 372, "sans", 8.5, C.muted); }
  return doc.output("blob");
}
// ---------- PDF beige (carta clásica A4, el diseño original de Novios de Ceci)
export async function quotePdfBeige(q, { url } = {}) {
  await WC.loadDeps();
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: "mm", format: "a4", compress: true, putOnlyUsedFonts: true });
  WC.registerPdfFonts(doc);
  const C = { bg: "#F6F0E6", detail: "#EFE6D8", ink: "#2B211A", gold: "#7A5A35", gold2: "#D9BF98", muted: "#6b5a4a" };
  const PW = 210, PH = 297, M = 22, CW = PW - 2 * M, t = totals(q), opts = optionsOf(q), team = isTeam(q), ty = evType(q), wed = ty === "boda", xv = ty === "xv", cur = q.currency || "PYG";
  doc.setProperties({ title: `Propuesta musical · ${couple(q)}`, author: team && wed ? "Orpheo · El Violín de Ceci" : "El Violín de Ceci", creator: "Panel de Ceci" });
  const page = () => { doc.setFillColor(C.bg); doc.rect(0, 0, PW, PH, "F"); doc.setDrawColor(C.gold2); doc.setLineWidth(0.3); doc.rect(10, 10, PW - 20, PH - 20, "S"); };
  const font = (f, pt, color = C.ink) => { doc.setFont("evdc-" + f, "normal"); doc.setFontSize(pt); doc.setTextColor(color); };
  const tracked = (s, x, y, pt, f = "sansB", color = C.gold, sp = 1.2, align = "center") => { font(f, pt, color); const w = doc.getTextWidth(s) + sp * (s.length - 1) * 0.35; doc.text(s, align === "center" ? x - w / 2 : x, y, { charSpace: sp * 0.35 }); };
  const diamond = (x, y, r, color) => { doc.setFillColor(color); doc.lines([[r, r], [-r, r], [-r, -r]], x, y - r, [1, 1], "F", true); };
  let y = 0;
  const need = (h) => { if (y + h > PH - 22) { doc.addPage(); page(); y = 26; } };
  page();
  // Encabezado
  tracked(team && wed ? "ORPHEO · PROPUESTA MUSICAL" : wed ? "NOVIOS DE CECI · PROPUESTA MUSICAL" : "EL VIOLÍN DE CECI · PROPUESTA MUSICAL", PW / 2, 26, 7.5);
  font("serif", 28); doc.text("La banda sonora", PW / 2, 40, { align: "center" }); doc.text(wed ? "de su boda." : xv ? "de tus XV." : "de su evento.", PW / 2, 50, { align: "center" });
  font("serifI", 19, C.gold); doc.text(couple(q) || " ", PW / 2, 62, { align: "center" });
  const meta = [q.event_date && fmtDay(q.event_date), q.venue, q.city].filter(Boolean).join(" · ");
  font("sans", 9, C.muted); if (meta) doc.text(meta, PW / 2, 69, { align: "center" });
  diamond(PW / 2, 75, 1.6, C.gold2);
  // Carta
  y = 84; font("serifI", 12.5); const intro = doc.splitTextToSize(q.intro || defaultIntro(q), CW - 10);
  doc.text(intro, PW / 2, y, { align: "center", lineHeightFactor: 1.35 }); y += intro.length * 12.5 * 0.3528 * 1.35 + 4;
  font("serifI", 12, C.gold); doc.text(team ? `${playerName(q)} · ${wed ? "Orpheo" : "El Violín de Ceci"}` : "Ceci", PW / 2, y + 1, { align: "center" }); y += 11;
  const head = (l, r) => { need(20); tracked(l, M, y, 7.5, "sansB", C.gold, 1.2, "left"); if (r) tracked(r, PW - M - 18, y, 7.5, "sansB", C.gold, 1.2, "left"); y += 3; doc.setDrawColor(C.gold2); doc.setLineWidth(0.3); doc.line(M, y, PW - M, y); y += 7; };
  const line = (label, detail, amount, tag = "", sub = "") => {
    font("sans", 8.5); const det = detail ? doc.splitTextToSize(detail, CW - 52) : [];
    need(12 + det.length * 4 + (sub ? 4 : 0) + (tag ? 4 : 0));
    if (tag) { tracked(tag, M, y - 0.5, 6.5, "sansB", C.gold, 1.2, "left"); y += 4; }
    font("serif", 13); doc.text(label, M, y); font("sans", 10.5); doc.text(fmtMoney(amount, cur), PW - M, y, { align: "right" });
    if (sub) { font("sans", 8, C.gold); doc.text(sub, PW - M, y + 4.4, { align: "right" }); }
    if (det.length) { font("sans", 8.5, C.muted); doc.text(det, M, y + 4.6, { lineHeightFactor: 1.3 }); }
    y += 5 + Math.max(det.length * 4, sub ? 4 : 0); doc.setDrawColor(C.detail); doc.line(M, y - 1.5, PW - M, y - 1.5); y += 4.5;
  };
  // Experiencias para elegir
  if (opts.length) {
    head(opts.length > 1 ? (xv ? "PAQUETES PARA ELEGIR" : "EXPERIENCIAS PARA ELEGIR") : (xv ? "TU PAQUETE" : "SU EXPERIENCIA"), "INVERSIÓN");
    for (const o of opts) line(optionLabel(o), [o.scope, o.detail].filter(Boolean).join(". "), o.amount, o.featured ? `RECOMENDADA PARA ${xv ? "VOS" : "USTEDES"}` : "", q.deposit_pct ? `Seña ${q.deposit_pct} %: ${fmtMoney(depositOf(o.amount, q), cur)}` : "");
    y += 2;
  }
  // Propuesta cerrada
  if (t.items.length) {
    head(opts.length ? "ADEMÁS, A MEDIDA" : xv ? "TU PROPUESTA" : "SU PROPUESTA", "INVERSIÓN");
    for (const it of t.items) line(it.label, it.detail, it.amount);
    need(34);
    const row = (label, value, f = "sans", pt = 10, color = C.ink) => { font(f, pt, color); doc.text(label, PW - M - 70, y); doc.text(value, PW - M, y, { align: "right" }); y += pt * 0.55 + 1.5; };
    if (t.discount) { row("Subtotal", fmtMoney(t.subtotal, cur), "sans", 9.5, C.muted); row("Descuento", "− " + fmtMoney(t.discount, cur), "sans", 9.5, C.muted); }
    y += 1; row("Total", fmtMoney(t.total, cur), "serifB", 16);
    if (q.deposit_pct) { row(`Seña para reservar (${q.deposit_pct} %)`, fmtMoney(t.deposit, cur), "sans", 9.5, C.gold); row("Saldo", fmtMoney(t.balance, cur), "sans", 9.5, C.muted); }
    y += 4;
  }
  // Qué incluye
  const inc = includes(q); font("sans", 9.5); const incLines = inc.map((s) => doc.splitTextToSize(s, CW - 22));
  const boxH = 16 + incLines.reduce((a, l) => a + l.length * 4.6 + 1.6, 0);
  need(boxH + 6);
  doc.setFillColor(C.detail); doc.roundedRect(M, y, CW, boxH, 3, 3, "F");
  font("serifI", 14); doc.text(wed && !team ? "Qué incluye ser Novios de Ceci" : wed ? "Así trabajamos" : "Qué incluye", M + 8, y + 10);
  let iy = y + 17;
  incLines.forEach((l) => { diamond(M + 9, iy - 1.4, 1, C.gold); font("sans", 9.5); doc.text(l, M + 14, iy, { lineHeightFactor: 1.3 }); iy += l.length * 4.6 + 1.6; });
  y += boxH + 8;
  // Importante y validez
  const notes = notesList(q); need(12); font("serifI", 13); doc.text("Importante", M, y); y += 6;
  for (const n of notes) { font("sans", 8.8, C.muted); const l = doc.splitTextToSize(n, CW - 6); need(l.length * 4 + 2); diamond(M + 1, y - 1.3, 0.8, C.gold2); doc.text(l, M + 5, y, { lineHeightFactor: 1.3 }); y += l.length * 4 + 1.8; }
  y += 2;
  if (obsList(q).length) { need(12); font("serifI", 13, C.ink); doc.text("Observaciones", M, y); y += 6;
    for (const o of obsList(q)) { font("sans", 8.8, C.ink); const l = doc.splitTextToSize(o, CW); need(l.length * 4 + 2); doc.text(l, M, y, { lineHeightFactor: 1.3 }); y += l.length * 4 + 1.8; } y += 2; }
  if (q.valid_until) { font("sansB", 8.8, C.gold); const vl = doc.splitTextToSize(`Propuesta válida hasta el ${fmtDay(q.valid_until)}.${wed && !team ? " Ceci toca en una sola boda por día: la fecha se confirma con la seña." : ""}`, CW); need(vl.length * 4 + 3); doc.text(vl, M, y, { lineHeightFactor: 1.3 }); y += vl.length * 4 + 4; }
  if (url) { need(8); font("sansB", 9.5, C.ink); doc.textWithLink("Ver la propuesta online →", M, y, { url }); doc.textWithLink("Reservar por WhatsApp →", M + 62, y, { url: whatsappReserve(q) }); }
  // Pie en todas las páginas
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); font("sans", 7.5, C.gold); doc.text(team && wed ? "Orpheo · una marca de El Violín de Ceci · WhatsApp 0985 689 454" : "El Violín de Ceci · Cecilia Lezcano · WhatsApp 0985 689 454 · elviolindececi.com", PW / 2, PH - 15, { align: "center" }); }
  return doc.output("blob");
}
// Elige el PDF según el estilo guardado en el presupuesto
export const PDF_STYLES = { v3: "Actual (como la página)", deck: "Presentación (azul y dorado)", beige: "Carta beige (clásica)" };
export const styleOf = (q) => (q?.pdf_style === "deck" || q?.pdf_style === "beige" ? q.pdf_style : "v3");
export async function pdfFor(q, opt = {}) {
  const st = styleOf(q);
  if (st === "beige") return quotePdfBeige(q, opt);
  if (st === "deck") return quotePdf(q, opt);
  const m = await import("./pdf-v3.js?v=5"); return m.quotePdfV3(q, opt);
}

export function pdfName(q) {
  const s = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `Propuesta-${styleOf(q) === "beige" ? "carta-" : styleOf(q) === "deck" ? "presentacion-" : ""}${evType(q) === "xv" ? "XV-" : ""}${s(q.partner1)}${q.partner2 && isWedding(q) ? "-y-" + s(q.partner2) : ""}.pdf`;
}

// ---------- CRM: valor de una propuesta
// Vendido: monto aceptado. Sembrado: total cerrado; si solo hay opciones, la recomendada (o la más baja).
export function quoteValue(q) {
  if (q.status === "accepted" && q.accepted_amount != null) return Number(q.accepted_amount) || 0;
  const t = totals(q); if (t.total) return t.total;
  const o = optionsOf(q); if (!o.length) return 0;
  const f = o.find((x) => x.featured); return f ? f.amount : Math.min(...o.map((x) => x.amount));
}
export const SOURCES = ["Instagram", "WhatsApp", "TikTok", "Referido", "Wedding planner", "Web", "Google", "Feria / evento", "Otro"];
