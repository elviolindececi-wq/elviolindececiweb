// Contenido editable de la propuesta musical (v3). Ceci lo edita en el panel: "Contenido de propuestas".
// Se guarda en pwe_content (un registro por tipo: boda, xv, corporativo). Lo que falta se completa con estos valores base.
// En los textos se puede usar {nombres}, {fecha}, {p1} y {p2}.

export const SITE = "https://elviolindececi.com";
const IMG = "/mi-boda/img/", HOME = "/assets/home/img/";
export const CONTENT_TYPES = { boda: "Bodas", xv: "XV años", corporativo: "Corporativos" };
export const contentTypeOf = (eventType) => (eventType === "xv" ? "xv" : eventType === "boda" || !eventType ? "boda" : "corporativo");

export const SECTIONS = [
  ["portada", "Portada", "Foto, crédito y textos de arriba"],
  ["carta", "Carta de Ceci", "Texto base, foto y firma"],
  ["video", "Video y canciones", "Link de Instagram o YouTube y temas para escuchar"],
  ["galeria", "Galería de novios", "Fotos de bodas con el nombre de cada pareja"],
  ["paquetes", "Paquetes", "Nombres, precios, instrumentos y qué incluye"],
  ["amedida", "A medida", "Texto e instrumentos para combinar"],
  ["equipos", "Equipos de sonido", "Foto, nombre, descripción y cantidad"],
  ["testimonios", "Testimonios", "Texto y nombre de cada pareja"],
  ["vip", "Primicia Novios de Ceci", "Solo bodas en las que toca Ceci"],
  ["pasos", "Cómo seguimos e Importante", "Los pasos para reservar y las condiciones"],
  ["cierre", "Cierre", "Título, texto y botones"],
];
export const SECTION_IDS = SECTIONS.map((s) => s[0]);
export const INSTRUMENTS = ["Violín", "Piano", "Cello", "Voz", "Saxo", "Guitarra"];

const INC_BODA = (rel, civ, piano, salon) => [
  { t: `${rel} momentos de la ceremonia religiosa`, on: true }, { t: "4 momentos del civil", on: civ },
  { t: piano ? "Violín y piano en vivo" : "Violín en vivo con pista", on: true }, { t: "Vals y salón de eventos", on: salon },
  { t: "Reunión de planificación, sonido y traslado", on: true }, { t: "Espacio Novios de Ceci", on: true },
];
const PACKS = {
  boda: [
    { key: "es-clasico", line: "esencial", tier: "Clásico", scope: "Ceremonia religiosa y civil", amount: 3500000, instruments: ["Violín"], includes: INC_BODA(8, true, false, false) },
    { key: "sg-clasico", line: "signature", tier: "Clásico", scope: "Ceremonia religiosa y civil", amount: 6000000, featured: true, instruments: ["Violín", "Piano"], includes: INC_BODA(9, true, true, false) },
    { key: "sg-premium", line: "signature", tier: "Premium", scope: "Ceremonia, civil y salón", amount: 7500000, instruments: ["Violín", "Piano"], includes: INC_BODA(9, true, true, true) },
  ],
  xv: [
    { key: "xv-clasico", line: "xv", tier: "Clásico", scope: "Baile del vals", amount: 2000000, instruments: ["Violín"], includes: [{ t: "Ambientación del vals", on: true }, { t: "Cena o recepción (50 min)", on: false }, { t: "Sonido con operador técnico", on: true }, { t: "Una reunión y traslado", on: true }] },
    { key: "xv-premium", line: "xv", tier: "Premium", scope: "Cena o recepción + vals", amount: 3500000, featured: true, instruments: ["Violín"], includes: [{ t: "Ambientación del vals", on: true }, { t: "Cena o recepción (50 min)", on: true }, { t: "Sonido con operador técnico", on: true }, { t: "Una reunión y traslado", on: true }] },
  ],
  corporativo: [],
};
const AUD = "/mi-boda/audio/";
const SONGS = [{ title: "Canon in D", moment: "Entrada de la novia", url: AUD + "canon-in-d.mp3" }, { title: "A Thousand Years", moment: "Anillos", url: AUD + "a-thousand-years.mp3" }, { title: "Viva la Vida", moment: "Salida de los novios", url: AUD + "viva-la-vida.mp3" }];
export const isAudio = (u) => /\.(mp3|m4a|aac|wav|ogg)(\?|#|$)/i.test(String(u || ""));
const EQUIPOS = [
  { photo: IMG + "propuesta/p-bose.png", name: "Bose S1 Pro", desc: "Parlante portátil e inalámbrico para música en vivo", qty: 1 },
  { photo: IMG + "propuesta/p-jbl.png", name: "JBL 12BT", desc: "Gran calidad de sonido y conexión bluetooth", qty: 2 },
  { photo: IMG + "propuesta/p-akg.png", name: "AKG inalámbrico", desc: "Libertad para moverse sin cables", qty: 1 },
];
const TESTIMONIOS = [
  { text: "Fue un sueño cumplido para Pao haber entrado con esa música al altar. Por fin se le cumplió, y con una interpretación espectacular.", name: "Fernando Correa" },
  { text: "Un sueño hecho realidad: entrar y escuchar el violín. Todo fue excelente, ¡amo este equipo!", name: "Paola Prieto" },
  { text: "Hiciste de nuestra ceremonia algo tan emotivo, con las canciones perfectas. ¡Nos hiciste llorar de emoción!", name: "Emily Verdejo" },
];
const GALERIA = [
  { photo: IMG + "parejas/paz-diego.webp", names: "Paz y Diego", credit: "@javiverafotografia" },
  { photo: IMG + "parejas/chele-dani.webp", names: "Chele y Dani", credit: "" },
  { photo: IMG + "parejas/maca-juli.webp", names: "Maca y Juli", credit: "" },
  { photo: IMG + "parejas/day-jesus.webp", names: "Day y Jesús", credit: "" },
];

export function defaultContent(type = "boda") {
  const wed = type === "boda", xv = type === "xv";
  return {
    order: [...SECTION_IDS], hidden: wed ? [] : ["vip", "galeria"].concat(type === "corporativo" ? ["testimonios"] : []),
    portada: { photo: wed ? IMG + "novios-vip-portada-1100.webp" : HOME + "violin-boda-ceremonia-principal-800.webp", credit: wed ? "Paz y Diego · Foto: @javiverafotografia" : "",
      eyebrow: xv ? "Propuesta musical para los XV de" : "Propuesta musical para", cta: xv ? "Ver tu propuesta" : "Ver su propuesta" },
    carta: { eyebrow: xv ? "Una carta para vos" : wed ? "Una carta para ustedes" : "Nuestra propuesta", photo: HOME + "cecilia-lezcano-violinista-bodas-800.webp", firma: "Ceci",
      text: wed ? "{p1}, {p2}: gracias por contarme su historia. Preparé esta propuesta pensando en cada momento de su ceremonia, para que la música diga lo que ustedes sienten. Toco en una sola boda por día, así que el {fecha} toda mi atención va a estar en ustedes."
        : xv ? "{p1}: la música es parte de la magia de una noche tan especial. Armamos esta propuesta pensando en cada momento de tu fiesta, para que cada instante tenga su propia banda sonora."
        : "Gracias por pensar en nosotros para su evento. Preparamos esta propuesta para que la música acompañe cada momento y deje una impresión inolvidable en sus invitados." },
    video: { eyebrow: "Antes de decidir", title: wed ? "Escuchen cómo va a sonar su ceremonia." : xv ? "Escuchá cómo va a sonar tu fiesta." : "Escuchen cómo suena en vivo.",
      text: wed ? "Tres versiones que suelen elegir nuestras parejas. Tóquenlas y imagínense entrando." : "Algunas versiones que solemos tocar en vivo.",
      url: "https://www.instagram.com/p/DT5sc1zEVbN/", cover: HOME + "violin-boda-ceremonia-principal-800.webp", songs: wed ? SONGS : SONGS.slice(0, 1).map((x) => ({ ...x, moment: xv ? "Entrada" : "En vivo" })) },
    galeria: { eyebrow: "Bodas que ya sonaron", title: "Parejas que eligieron a Ceci.", text: "", items: wed ? GALERIA : [] },
    paquetes: { eyebrow: xv ? "Tu inversión" : "Su inversión", title: xv ? "Elegí tu experiencia" : "Elijan su experiencia",
      text: wed ? "Las tres incluyen reunión de planificación, sonido profesional, asesoramiento y traslado. Cambia cuántos momentos musicalizamos y si suma piano en vivo." : "Todas incluyen sonido profesional, asesoramiento y traslado.",
      items: PACKS[type] || [] },
    amedida: { eyebrow: xv ? "¿Soñás con otra combinación?" : "¿Sueñan con otra combinación?", title: "Armamos su formato a medida: dúo, trío o cuarteto, con los instrumentos que imaginen.", instruments: [...INSTRUMENTS], cta: "Pedir una a medida" },
    equipos: { eyebrow: "Incluido en todas", title: "Sonido de primer nivel.", text: "Llevamos nuestro propio equipo, con operador, para que se escuche perfecto en la iglesia, al aire libre o en el salón.", items: EQUIPOS },
    testimonios: { eyebrow: "Lo que dicen las parejas", title: "Ellos ya lo vivieron.", items: TESTIMONIOS },
    vip: { eyebrow: "Una primicia", title: "Al reservar, son Novios de Ceci.", text: "Se abre su espacio privado para diseñar la banda sonora canción por canción, con Ceci a su lado hasta el gran día.",
      bullets: ["Su banda sonora, momento por momento", "Una carta de Ceci y las piezas del gran día", "Regalo: la guía “Nos comprometimos, ¿y ahora qué?”"] },
    pasos: { eyebrow: "Cómo seguimos", items: [
      { title: xv ? "Elegís tu experiencia" : "Eligen su experiencia", text: "y nos escriben por WhatsApp." },
      { title: "Firman el contrato y abonan la seña:", text: "la fecha queda reservada." },
      { title: wed ? "Se abre su espacio Novios de Ceci" : "Armamos juntos el repertorio", text: wed ? "y empezamos a armar su banda sonora." : "para cada momento del evento." },
    ] },
    cierre: { eyebrow: wed ? "Una sola boda por día" : "Fechas limitadas", title: "El {fecha} todavía está libre.", text: wed ? "Cuando una fecha se reserva, deja de estar disponible. Escríbannos y la apartamos para ustedes." : "Cuando una fecha se reserva, deja de estar disponible. Escribinos y la apartamos." },
  };
}

// Mezcla lo guardado con los valores base (sección por sección, sin perder campos nuevos).
export function mergeContent(type, saved) {
  const base = defaultContent(type), out = { ...base };
  if (!saved || typeof saved !== "object") return out;
  for (const k of Object.keys(base)) {
    if (k === "order") { const o = Array.isArray(saved.order) ? saved.order.filter((x) => SECTION_IDS.includes(x)) : []; out.order = [...o, ...SECTION_IDS.filter((x) => !o.includes(x))]; }
    else if (k === "hidden") out.hidden = Array.isArray(saved.hidden) ? saved.hidden.filter((x) => SECTION_IDS.includes(x)) : base.hidden;
    else if (saved[k] && typeof saved[k] === "object") out[k] = { ...base[k], ...saved[k] };
  }
  return out;
}

export async function fetchContent(type, { url, key, token } = {}) {
  try {
    const r = await fetch(`${url}/rest/v1/pwe_content?select=data&event_type=eq.${encodeURIComponent(type)}`, { headers: { apikey: key, ...(token ? { Authorization: "Bearer " + token } : {}) } });
    const rows = r.ok ? await r.json() : [];
    return mergeContent(type, rows[0]?.data);
  } catch (e) { return mergeContent(type, null); }
}

// Reemplaza {nombres}, {fecha}, {p1}, {p2} en un texto.
export function fill(text, vars) { return String(text || "").replace(/\{(nombres|fecha|p1|p2)\}/g, (_, k) => vars[k] || ""); }

// Paquetes base del contenido como opciones de un presupuesto nuevo.
export const packagesAsOptions = (c) => (c.paquetes.items || []).map((p, i) => ({ kind: "option", key: p.key || "pk" + i, line: p.line || "", tier: p.tier || "", scope: p.scope || "", amount: Number(p.amount) || 0, featured: !!p.featured, instruments: [...(p.instruments || [])], includes: (p.includes || []).map((x) => ({ ...x })) }));

// Link de video (Instagram o YouTube) → URL para incrustar.
export function embedUrl(u) {
  const s = String(u || "").trim();
  let m = s.match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/i); if (m) return `https://www.instagram.com/${m[1]}/${m[2]}/embed`;
  m = s.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/i); if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`;
  return "";
}
