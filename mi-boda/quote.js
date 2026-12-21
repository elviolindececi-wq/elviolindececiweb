// Presupuestos de El Violín de Ceci / Orpheo: catálogo, textos, totales y PDF (panel + propuesta pública).
// Estilo de la presentación "BODAS · El violín de Ceci": azul noche, cintas doradas, títulos con serif.
import * as WC from "./welcome-card.js?v=10";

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
export const optionLabel = (o) => `${LINES[o.line]?.title || "Experiencia"} · ${o.tier}`;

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
const clean = (i) => ({ kind: i.kind === "option" ? "option" : "item", key: i.key || "", line: i.line || "", tier: i.tier || "", label: String(i.label || "").trim(), scope: String(i.scope || "").trim(), detail: String(i.detail || "").trim(), amount: Number(i.amount) || 0, featured: !!i.featured });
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
    "Novios VIP: su espacio privado para diseñar la banda sonora, canción por canción.",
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

${!t && isWedding(q) ? "Adentro también pueden ver cómo se vive la experiencia Novios VIP. " : ""}Cualquier duda, estoy acá.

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

// ---------- PDF (A4 apaisado, estilo presentación)
async function imgData(src, w, h, round = false) {
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = ko; i.src = src; });
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    if (round) { x.beginPath(); x.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2); x.clip(); }
    const s = Math.max(w / img.width, h / img.height); x.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 3, img.width * s, img.height * s);
    return c.toDataURL(round ? "image/png" : "image/jpeg", 0.85);
  } catch (e) { return null; }
}
export async function quotePdf(q, { url, base = new URL("./", import.meta.url).href } = {}) {
  await WC.loadDeps();
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape", compress: true, putOnlyUsedFonts: true });
  WC.registerPdfFonts(doc);
  const C = { bg: "#0C1520", ink: "#F4EFE8", gold: "#E3BE85", gold2: "#B9853F", muted: "#A9B1BD", line: "#33404F" };
  const W = 297, H = 210, team = isTeam(q), cur = q.currency || "PYG", opts = optionsOf(q), t = totals(q);
  doc.setProperties({ title: `Propuesta musical · ${couple(q)}`, author: team ? "Orpheo · El Violín de Ceci" : "El Violín de Ceci", creator: "Panel de Ceci" });
  const font = (f, pt, color = C.ink) => { doc.setFont("evdc-" + f, "normal"); doc.setFontSize(pt); doc.setTextColor(color); };
  // Fondo azul noche con dos cintas doradas (curvas Bézier)
  const ribbon = (seed) => {
    doc.setFillColor(C.bg); doc.rect(0, 0, W, H, "F");
    doc.setLineCap("round");
    const A = seed % 2 ? [[-8, 58, 30, 10, 62, -10], [236, 222, 268, 176, 306, 152]] : [[-8, 112, 18, 40, 76, -10], [244, 222, 276, 186, 306, 168]];
    A.forEach(([x1, y1, cx, cy, x2, y2], i) => {
      doc.setDrawColor(C.gold2); doc.setLineWidth(i ? 4.6 : 3.8); doc.lines([[cx - x1, cy - y1, cx - x1, cy - y1, x2 - x1, y2 - y1]], x1, y1, [1, 1], "S");
      doc.setDrawColor(C.gold); doc.setLineWidth(0.3); doc.lines([[cx - x1 + 10, cy - y1 + 6, cx - x1 + 10, cy - y1 + 6, x2 - x1 + 12, y2 - y1 + 10]], x1 + 4, y1 + 9, [1, 1], "S");
    });
  };
  const center = (s, y, f, pt, color) => { font(f, pt, color); doc.text(s, W / 2, y, { align: "center" }); };
  const title = (s, y, sub = "") => { font("serifB", 26); const w = doc.getTextWidth(s); font("serifI", 14); const ws = sub ? doc.getTextWidth("  " + sub) : 0; const x = (W - w - ws) / 2; font("serifB", 26); doc.text(s, x, y); if (sub) { font("serifI", 14, C.gold); doc.text("  " + sub, x + w, y); } };
  const foot = () => { font("sans", 7.5, C.muted); doc.text(team ? "Orpheo · una marca de El Violín de Ceci" : "El violín de Ceci · Producciones", 16, H - 10); doc.text(`${PHONES} · ${EMAIL} · @elviolindececi`, W - 16, H - 10, { align: "right" }); };
  const mono = (x, y, w, color) => { const sx = w / WC.MONO_W, toks = WC.MONO_D.match(/[MLCZ]|-?\d*\.?\d+/g); let i = 0, cmd = ""; const out = []; const P = () => [x + +toks[i++] * sx, y + +toks[i++] * sx];
    while (i < toks.length) { if (/[MLCZ]/.test(toks[i])) cmd = toks[i++]; if (cmd === "M") out.push({ op: "m", c: P() }); else if (cmd === "L") out.push({ op: "l", c: P() }); else if (cmd === "C") out.push({ op: "c", c: [...P(), ...P(), ...P()] }); else if (cmd === "Z") { out.push({ op: "h", c: [] }); cmd = ""; } }
    doc.setFillColor(color); doc.path(out); doc.fillEvenOdd(); };

  // 1 · Portada
  ribbon(0);
  if (!team) mono(W / 2 - 17, 40, 34, C.ink);
  center(team ? "Orpheo" : "El violín de Ceci", team ? 80 : 86, "serif", 22, C.gold);
  center(team ? "UNA MARCA DE EL VIOLÍN DE CECI" : "PRODUCCIONES", team ? 88 : 94, "sans", 8.5, C.gold);
  center(evType(q) === "xv" ? "Propuesta musical para los XV de" : evType(q) === "boda" ? "Propuesta musical para" : "Propuesta musical para", 122, "sans", 10, C.muted);
  center(couple(q) || " ", 136, "serifI", 30, C.ink);
  const meta = [q.event_date && fmtDay(q.event_date), q.venue, q.city].filter(Boolean).join(" · ");
  if (meta) center(meta, 147, "sans", 10, C.muted);
  center(isWedding(q) ? "Hacemos que la música cree momentos inolvidables en el día más importante de su vida." : "Hacemos que la música cree momentos inolvidables en cada evento.", 172, "serifI", 13, C.gold);

  // 2 · Propuesta de valor + proceso
  doc.addPage(); ribbon(1);
  const ph = team || !isWedding(q) ? null : await imgData(base + "../assets/home/img/cecilia-lezcano-violinista-bodas-800.webp", 600, 600, true);
  const tx = ph ? 92 : 40;
  if (ph) { doc.addImage(ph, "PNG", 22, 26, 58, 58); doc.setDrawColor(C.gold); doc.setLineWidth(0.4); doc.circle(51, 55, 30.5, "S"); }
  font("serifB", 22); doc.text("Propuesta de valor", tx, 40);
  doc.setDrawColor(C.gold); doc.setLineWidth(0.3); doc.line(tx, 44, tx + 48, 44);
  font("sans", 10); const iv = doc.splitTextToSize(q.intro || defaultIntro(q), W - tx - 30); doc.text(iv, tx, 52, { lineHeightFactor: 1.45 });
  title("Nuestro proceso de trabajo", 112);
  const sx = 26, sw = (W - 52) / 5;
  doc.setDrawColor(C.gold); doc.setLineWidth(0.3); doc.line(sx + sw / 2, 128, sx + sw * 4.5, 128);
  processFor(q).forEach(([h, d], i) => { const cx = sx + sw * i + sw / 2; doc.setFillColor(C.gold); doc.circle(cx, 128, 2.6, "F");
    font("sansB", 8, C.gold); doc.text(h.toUpperCase(), cx, 140, { align: "center" }); font("sans", 8.2); doc.text(doc.splitTextToSize(d, sw - 8), cx, 147, { align: "center", lineHeightFactor: 1.35 }); });
  foot();

  // 3 · Experiencias para elegir (por línea)
  const lines = [...new Set(opts.map((o) => o.line))];
  for (const ln of lines) {
    doc.addPage(); ribbon(2); const L = LINES[ln] || { title: "Experiencias", sub: "", tagline: "" };
    title(L.title, 34, L.sub ? `(${L.sub})` : "");
    if (L.tagline) { font("sans", 10.5, C.gold); doc.text(doc.splitTextToSize(L.tagline, 230), W / 2, 44, { align: "center" }); }
    const list = opts.filter((o) => o.line === ln), cw = (W - 40) / Math.max(list.length, 1);
    list.forEach((o, i) => {
      const cx = 20 + cw * i + cw / 2, x0 = 20 + cw * i + 4;
      if (o.featured) { doc.setDrawColor(C.gold); doc.setLineWidth(0.5); doc.roundedRect(x0, 54, cw - 8, 128, 3, 3, "S"); font("sansB", 7, C.gold); doc.text("RECOMENDADA PARA USTEDES", cx, 61, { align: "center" }); }
      font("serif", 20, C.gold); doc.text(o.tier || o.label, cx, 74, { align: "center" });
      font("sansB", 9.5); doc.text(doc.splitTextToSize(o.scope, cw - 18), cx, 86, { align: "center", lineHeightFactor: 1.3 });
      font("sans", 8.5, "#DCE0E6"); doc.text(doc.splitTextToSize(o.detail, cw - 20), cx, 100, { align: "center", lineHeightFactor: 1.4 });
      font("serif", 15, C.gold); doc.text(fmtMoney(o.amount, cur), cx, 164, { align: "center" });
      if (q.deposit_pct) { font("sans", 8, C.muted); doc.text(`Seña ${q.deposit_pct}%: ${fmtMoney(depositOf(o.amount, q), cur)}`, cx, 171, { align: "center" }); }
    });
    foot();
  }
  // Propuesta cerrada (conceptos que suman)
  if (t.items.length) {
    doc.addPage(); ribbon(3); title(opts.length ? "Su propuesta a medida" : "Su propuesta", 34);
    let y = 54; const x1 = 50, x2 = W - 50;
    font("sansB", 7.5, C.gold); doc.text("CONCEPTO", x1, y); doc.text("INVERSIÓN", x2, y, { align: "right" }); y += 3; doc.setDrawColor(C.gold); doc.setLineWidth(0.3); doc.line(x1, y, x2, y); y += 9;
    for (const it of t.items) { font("serif", 13); doc.text(it.label, x1, y); font("sans", 10.5); doc.text(fmtMoney(it.amount, cur), x2, y, { align: "right" });
      if (it.detail) { font("sans", 8.5, C.muted); const d = doc.splitTextToSize(it.detail, 140); doc.text(d, x1, y + 5); y += d.length * 4; } y += 6; doc.setDrawColor(C.line); doc.line(x1, y, x2, y); y += 8; }
    const row = (l, v, f = "sans", pt = 10, c = C.ink) => { font(f, pt, c); doc.text(l, x2 - 90, y); doc.text(v, x2, y, { align: "right" }); y += pt * 0.55 + 2; };
    if (t.discount) { row("Subtotal", fmtMoney(t.subtotal, cur), "sans", 9.5, C.muted); row("Descuento", "− " + fmtMoney(t.discount, cur), "sans", 9.5, C.muted); }
    row("Total", fmtMoney(t.total, cur), "serifB", 17, C.gold);
    if (q.deposit_pct) { row(`Seña para reservar (${q.deposit_pct}%)`, fmtMoney(t.deposit, cur), "sans", 9.5); row("Saldo", fmtMoney(t.balance, cur), "sans", 9.5, C.muted); }
    foot();
  }

  // 4 · Importante + qué incluye + cierre
  doc.addPage(); ribbon(1); title("Importante", 32);
  doc.setDrawColor(C.gold); doc.setLineWidth(0.3); doc.line(W / 2 - 40, 36, W / 2 + 40, 36);
  let y = 50; const notes = notesList(q);
  if (q.valid_until) notes.push(`Propuesta válida hasta el ${fmtDay(q.valid_until)}.`);
  for (const n of notes) { font("sans", 10); const l = doc.splitTextToSize(n, 200); doc.setFillColor(C.gold); doc.circle(47, y - 1.3, 0.9, "F"); doc.text(l, 52, y, { lineHeightFactor: 1.4 }); y += l.length * 5.2 + 2.5; }
  y += 6; font("serifI", 15, C.gold); doc.text(team || !isWedding(q) ? "Lo que incluye" : "Lo que incluye ser Novios VIP", 52, y); y += 8;
  for (const n of includes(q)) { doc.setFillColor(C.gold); doc.circle(53, y - 1.3, 0.8, "F"); font("sans", 9.5, "#DCE0E6"); doc.text(n, 57, y); y += 6; }
  center(evType(q) === "xv" ? "¿Querés escucharme en vivo?" : "¿Qué nivel de experiencia desean crear?", Math.max(y + 16, 172), "serifB", 17, C.gold);
  if (url) { font("sansB", 9.5, C.ink); const yy = Math.max(y + 26, 182); doc.textWithLink("Ver la propuesta online →", W / 2 - 62, yy, { url }); doc.textWithLink("Reservar por WhatsApp →", W / 2 + 10, yy, { url: whatsappReserve(q) }); }
  foot();
  return doc.output("blob");
}
export function pdfName(q) {
  const s = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `Propuesta-${evType(q) === "xv" ? "XV-" : ""}${s(q.partner1)}${q.partner2 && isWedding(q) ? "-y-" + s(q.partner2) : ""}.pdf`;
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
