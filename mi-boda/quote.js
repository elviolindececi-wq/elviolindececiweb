// Presupuestos de El Violín de Ceci / Orpheo: textos, totales y PDF (se usa en el panel y en la propuesta pública).
import * as WC from "./welcome-card.js?v=10";

export const QUOTE_URL = "https://elviolindececi.com/mi-boda/propuesta/?t=";
export const CECI_PHONE = "595985689454";
export const SERVICE_PRESETS = ["Previa", "Ceremonia religiosa", "Ceremonia civil", "Cóctel", "Cena", "Primer baile", "Momento WOW", "Traslado"];

export const fmtMoney = (n, cur = "PYG") => new Intl.NumberFormat("es-PY", { style: "currency", currency: cur, maximumFractionDigits: cur === "PYG" ? 0 : 2 }).format(Number(n) || 0);
export const fmtDay = (d) => (d ? new Intl.DateTimeFormat("es-PY", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z")) : "");
export const isTeam = (q) => q?.violinist === "equipo";
export const playerName = (q) => (isTeam(q) ? (q.violinist_name || "nuestra violinista") : "Ceci");
export const couple = (q) => [q.partner1, q.partner2].map((s) => String(s || "").trim()).filter(Boolean).join(" & ");

export function totals(q) {
  const items = (q.items || []).map((i) => ({ label: String(i.label || "").trim(), detail: String(i.detail || "").trim(), amount: Number(i.amount) || 0 })).filter((i) => i.label);
  const subtotal = items.reduce((a, i) => a + i.amount, 0), discount = Math.min(Number(q.discount) || 0, subtotal), total = Math.max(subtotal - discount, 0);
  const deposit = Math.round(total * (Number(q.deposit_pct) || 0) / 100);
  return { items, subtotal, discount, total, deposit, balance: total - deposit };
}
export function daysLeft(validUntil) {
  if (!validUntil) return null;
  const today = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(new Date()) + "T12:00:00Z");
  return Math.round((new Date(validUntil + "T12:00:00Z") - today) / 86400000);
}

export function defaultIntro(q) {
  return isTeam(q)
    ? "Gracias por pensar en Orpheo para la música de su boda. Les preparamos esta propuesta con el mismo método de El Violín de Ceci: cada momento con la canción justa, en el tiempo justo, y un espacio privado para armar juntos su banda sonora."
    : "Gracias por pensar en mí para la música de su boda. Les preparé esta propuesta pensando en lo que me contaron: cada momento con la canción justa, en el tiempo justo. Toco en una sola boda por día, así que ese día toda mi atención va a estar en ustedes.";
}
export const DEFAULT_NOTES = "La fecha queda reservada al abonar la seña. El saldo se abona antes de la boda, en la fecha que acordemos.";

export function includes(q) {
  return isTeam(q) ? [
    "Música en vivo con una violinista de Orpheo, con el método de El Violín de Ceci.",
    "Espacio privado para armar su banda sonora, momento por momento.",
    "Sugerencias de protocolo para cada entrada.",
    "Ficha musical lista para compartir con su wedding planner.",
  ] : [
    "Ceci en persona: toca en una sola boda por día.",
    "Novios VIP: su espacio privado para diseñar la banda sonora, canción por canción.",
    "Protocolo de cada entrada y ficha musical para su wedding planner.",
    "Carta de bienvenida y las piezas de “Hoy es el día” y “Ayer se casaron”.",
    "Regalo: la guía completa “Nos comprometimos, ¿y ahora qué?”.",
  ];
}

export function whatsappToCouple(q, phone) {
  const t = isTeam(q);
  const text = `Hola, ${couple(q)} 🤍

${t ? "Les comparto la propuesta de Orpheo para la música de su boda" : "Les comparto la propuesta para la música de su boda"}${q.event_date ? ` del ${fmtDay(q.event_date)}` : ""}. La preparé especialmente para ustedes:

${QUOTE_URL}${q.token}

${t ? "" : "Adentro también pueden ver cómo se vive la experiencia Novios VIP. "}Cualquier duda, estoy acá.

Con cariño,
${t ? `${playerName(q)} · Orpheo` : "Ceci"}`;
  const n = WC.waNumber(phone);
  return { text, url: n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : "" };
}
export function whatsappReserve(q) {
  const text = `¡Hola Ceci! Somos ${couple(q)}. Vimos la propuesta${q.event_date ? ` para el ${fmtDay(q.event_date)}` : ""} y queremos reservar la fecha 🤍`;
  return `https://wa.me/${CECI_PHONE}?text=${encodeURIComponent(text)}`;
}
export function whatsappAsk(q) {
  return `https://wa.me/${CECI_PHONE}?text=${encodeURIComponent(`¡Hola Ceci! Somos ${couple(q)}. Vimos la propuesta y tenemos una consulta:`)}`;
}

// ---------- PDF A4
export async function quotePdf(q, { url } = {}) {
  await WC.loadDeps();
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: "mm", format: "a4", compress: true, putOnlyUsedFonts: true });
  WC.registerPdfFonts(doc);
  const C = { bg: "#F6F0E6", detail: "#EFE6D8", ink: "#2B211A", gold: "#7A5A35", gold2: "#D9BF98", muted: "#6b5a4a" };
  const PW = 210, PH = 297, M = 22, CW = PW - 2 * M, t = totals(q), team = isTeam(q), cur = q.currency || "PYG";
  doc.setProperties({ title: `Propuesta musical · ${couple(q)}`, author: team ? "Orpheo · El Violín de Ceci" : "El Violín de Ceci", creator: "Panel de Ceci" });
  const page = () => { doc.setFillColor(C.bg); doc.rect(0, 0, PW, PH, "F"); doc.setDrawColor(C.gold2); doc.setLineWidth(0.3); doc.rect(10, 10, PW - 20, PH - 20, "S"); };
  const font = (f, pt, color = C.ink) => { doc.setFont("evdc-" + f, "normal"); doc.setFontSize(pt); doc.setTextColor(color); };
  const tracked = (s, x, y, pt, f = "sansB", color = C.gold, sp = 1.2, align = "center") => { font(f, pt, color); const w = doc.getTextWidth(s) + sp * (s.length - 1) * 0.35; doc.text(s, align === "center" ? x - w / 2 : x, y, { charSpace: sp * 0.35 }); };
  let y = 0;
  const need = (h) => { if (y + h > PH - 20) { doc.addPage(); page(); y = 26; } };
  page();
  // Encabezado
  tracked(team ? "ORPHEO · PROPUESTA MUSICAL" : "NOVIOS VIP · PROPUESTA MUSICAL", PW / 2, 26, 7.5);
  font("serif", 28); doc.text("La banda sonora", PW / 2, 40, { align: "center" }); doc.text("de su boda.", PW / 2, 50, { align: "center" });
  font("serifI", 19, C.gold); doc.text(couple(q) || " ", PW / 2, 62, { align: "center" });
  const meta = [q.event_date && fmtDay(q.event_date), q.venue, q.city].filter(Boolean).join(" · ");
  font("sans", 9, C.muted); if (meta) doc.text(meta, PW / 2, 69, { align: "center" });
  doc.setFillColor(C.gold2); const dx = PW / 2, dyy = 75; doc.lines([[1.6, 1.6], [-1.6, 1.6], [-1.6, -1.6]], dx, dyy - 1.6, [1, 1], "F", true);
  // Carta
  y = 84; font("serifI", 12.5); const intro = doc.splitTextToSize(q.intro || defaultIntro(q), CW - 10);
  doc.text(intro, PW / 2, y, { align: "center", lineHeightFactor: 1.35 }); y += intro.length * 12.5 * 0.3528 * 1.35 + 4;
  font("serifI", 12, C.gold); doc.text(team ? `${playerName(q)} · Orpheo` : "Ceci", PW / 2, y + 1, { align: "center" }); y += 10;
  // Inversión
  need(40); tracked("SU PROPUESTA", M, y, 7.5, "sansB", C.gold, 1.2, "left"); tracked("INVERSIÓN", PW - M - 18, y, 7.5, "sansB", C.gold, 1.2, "left"); y += 3;
  doc.setDrawColor(C.gold2); doc.setLineWidth(0.3); doc.line(M, y, PW - M, y); y += 7;
  for (const it of t.items) {
    const det = it.detail ? (font("sans", 8.5), doc.splitTextToSize(it.detail, CW - 50)) : [];
    need(10 + det.length * 4);
    font("serif", 13); doc.text(it.label, M, y); font("sans", 10.5); doc.text(fmtMoney(it.amount, cur), PW - M, y, { align: "right" });
    if (det.length) { font("sans", 8.5, C.muted); doc.text(det, M, y + 4.6, { lineHeightFactor: 1.3 }); }
    y += 5 + det.length * 4; doc.setDrawColor(C.detail); doc.line(M, y - 1.5, PW - M, y - 1.5); y += 4.5;
  }
  need(34);
  const row = (label, value, f = "sans", pt = 10, color = C.ink) => { font(f, pt, color); doc.text(label, PW - M - 70, y); doc.text(value, PW - M, y, { align: "right" }); y += pt * 0.55 + 1.5; };
  if (t.discount) { row("Subtotal", fmtMoney(t.subtotal, cur), "sans", 9.5, C.muted); row("Descuento", "− " + fmtMoney(t.discount, cur), "sans", 9.5, C.muted); }
  y += 1; row("Total", fmtMoney(t.total, cur), "serifB", 16);
  if (q.deposit_pct) { row(`Seña para reservar (${q.deposit_pct} %)`, fmtMoney(t.deposit, cur), "sans", 9.5, C.gold); row("Saldo", fmtMoney(t.balance, cur), "sans", 9.5, C.muted); }
  y += 4;
  // Qué incluye
  const inc = includes(q); font("sans", 9.5); const incLines = inc.map((s) => doc.splitTextToSize(s, CW - 22));
  const boxH = 16 + incLines.reduce((a, l) => a + l.length * 4.6 + 1.6, 0);
  need(boxH + 6);
  doc.setFillColor(C.detail); doc.roundedRect(M, y, CW, boxH, 3, 3, "F");
  font("serifI", 14); doc.text(team ? "Así trabajamos" : "Qué incluye ser Novios VIP", M + 8, y + 10);
  let iy = y + 17;
  incLines.forEach((l) => { doc.setFillColor(C.gold); doc.lines([[1, 1], [-1, 1], [-1, -1]], M + 9, iy - 2.4, [1, 1], "F", true); font("sans", 9.5); doc.text(l, M + 14, iy, { lineHeightFactor: 1.3 }); iy += l.length * 4.6 + 1.6; });
  y += boxH + 7;
  // Condiciones y validez
  const notes = doc.splitTextToSize((q.notes || DEFAULT_NOTES).trim(), CW); font("sans", 8.5, C.muted);
  need(notes.length * 4 + (q.valid_until ? 9 : 0) + (url ? 6 : 0) + 2); doc.text(notes, M, y, { lineHeightFactor: 1.35 }); y += notes.length * 4 + 3;
  if (q.valid_until) { font("sansB", 8.5, C.gold); const vl = doc.splitTextToSize(`Propuesta válida hasta el ${fmtDay(q.valid_until)}.${team ? "" : " Ceci toca en una sola boda por día: la fecha se confirma con la seña."}`, CW); doc.text(vl, M, y, { lineHeightFactor: 1.3 }); y += vl.length * 4 + 3.5; }
  if (url) { font("sansB", 9.5, C.ink); doc.textWithLink("Ver la propuesta online →", M, y, { url }); doc.textWithLink("Reservar por WhatsApp →", M + 62, y, { url: whatsappReserve(q) }); }
  // Pie
  font("sans", 7.5, C.gold);
  doc.text(team ? "Orpheo · una marca de El Violín de Ceci · WhatsApp +595 985 689454" : "El Violín de Ceci · Cecilia Lezcano · WhatsApp +595 985 689454 · elviolindececi.com", PW / 2, PH - 15, { align: "center" });
  return doc.output("blob");
}
export function pdfName(q) {
  const s = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `Propuesta-${s(q.partner1)}${q.partner2 ? "-y-" + s(q.partner2) : ""}.pdf`;
}
