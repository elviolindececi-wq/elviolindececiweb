// PDF de la propuesta con la estética actual (v3): beige cálido, Cormorant Garamond + Poppins, A4 vertical.
// Usa el mismo contenido que la página (lo que Ceci edita en "Contenido de propuestas") + los datos del presupuesto.
import * as WC from "./welcome-card.js?v=12";
import * as Q from "./quote.js?v=10";
import { fetchContent, contentTypeOf, fill } from "./proposal-content.js?v=4";

const SB = "https://otpuehfoxrlhjskncebz.supabase.co", KEY = "sb_publishable_lSkLpUm7iNYkW0iuf-8u2g_oCL1ya9t";
const FONTS = { se: "V3-Cormorant-Medium.ttf", seB: "V3-Cormorant-SemiBold.ttf", seI: "V3-Cormorant-MediumItalic.ttf", sa: "V3-Poppins-Regular.ttf", saM: "V3-Poppins-Medium.ttf", saI: "V3-Poppins-Italic.ttf" };
const bin = {};
const B64 = (buf) => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const C = { iv: "#F6F0E6", pa: "#EFE6D8", cr: "#FBF7F0", ink: "#2B211A", au: "#7A5A35", au2: "#C9A97A", li: "#E3D6C2", mu: "#6B5A4A", off: "#9A8A78", gold: "#D9BF98", soft: "#E6DAC6" };

// Imagen recortada tipo "cover" (o "contain") a un tamaño en px; devuelve dataURL JPEG/PNG.
async function pic(src, w, h, { fit = "cover", posY = 0.3, png = false, gray = false, shade = false } = {}) {
  if (!src) return null;
  try {
    const url = new URL(src, location.href).href;
    const img = await new Promise((ok, ko) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    if (!png) { x.fillStyle = C.pa; x.fillRect(0, 0, w, h); }
    const s = fit === "cover" ? Math.max(w / img.width, h / img.height) : Math.min(w / img.width, h / img.height);
    const dw = img.width * s, dh = img.height * s;
    if (gray) x.filter = "grayscale(1)";
    x.drawImage(img, (w - dw) / 2, fit === "cover" ? (h - dh) * posY : (h - dh) / 2, dw, dh);
    if (shade) { x.filter = "none"; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(30,22,16,.5)"); g.addColorStop(0.12, "rgba(30,22,16,0)"); g.addColorStop(0.45, "rgba(30,22,16,.05)"); g.addColorStop(0.75, "rgba(30,22,16,.7)"); g.addColorStop(1, "rgba(30,22,16,.92)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    return c.toDataURL(png ? "image/png" : "image/jpeg", 0.86);
  } catch (e) { return null; }
}

export async function quotePdfV3(q, { url, content } = {}) {
  await WC.loadDeps();
  const base = new URL("./", import.meta.url).href;
  await Promise.all(Object.values(FONTS).map(async (f) => { if (!bin[f]) bin[f] = await fetch(base + "fonts/" + f).then((r) => r.arrayBuffer()); }));
  const c = content || await fetchContent(contentTypeOf(q.event_type), { url: SB, key: KEY });
  const { jsPDF } = window.jspdf, W = 595.28, H = 841.89, M = 44;
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true, putOnlyUsedFonts: true });
  for (const [k, f] of Object.entries(FONTS)) { doc.addFileToVFS(f, B64(bin[f])); doc.addFont(f, "v3-" + k, "normal"); }
  const team = Q.isTeam(q), ty = Q.evType(q), wed = ty === "boda", xv = ty === "xv", orph = team && wed;
  const cur = q.currency || "PYG", opts = Q.optionsOf(q), t = Q.totals(q), names = Q.couple(q), you = xv ? "vos" : "ustedes";
  const vars = { nombres: names, p1: q.partner1 || "", p2: q.partner2 || "", fecha: q.event_date ? Q.fmtDay(q.event_date).replace(/ de \d{4}$/, "") : "" };
  const F = (s) => fill(s, vars);
  const hidden = new Set(c.hidden || []), show = (id) => !hidden.has(id);
  doc.setProperties({ title: `Propuesta musical · ${names}`, author: orph ? "Orpheo · El Violín de Ceci" : "El Violín de Ceci", creator: "Panel de Ceci" });

  const font = (f, pt, color = C.ink) => { doc.setFont("v3-" + f, "normal"); doc.setFontSize(pt); doc.setTextColor(color); };
  const T = (s, x, y, f, pt, color, o = {}) => { font(f, pt, color); doc.text(String(s), x, y, o); };
  const P = (s, x, y, w, f = "sa", pt = 10, color = C.ink, o = {}) => { font(f, pt, color); const l = doc.splitTextToSize(String(s || ""), w); doc.text(l, x, y, { lineHeightFactor: o.lh || 1.45, align: o.align || "left" }); return y + l.length * pt * (o.lh || 1.45); };
  const eye = (s, x, y, color = C.au, align = "left") => { font("sa", 7.5, color); doc.text(String(s).toUpperCase(), x, y, { charSpace: 1.6, align }); };
  const bg = (color = C.iv) => { doc.setFillColor(color); doc.rect(0, 0, W, H, "F"); };
  const alpha = (a) => doc.setGState(new doc.GState({ opacity: a }));
  const foot = (dark = false) => T(`${orph ? "Orpheo · una marca de El Violín de Ceci" : "El Violín de Ceci"}  ·  ${Q.PHONES}  ·  elviolindececi.com`, W / 2, H - 22, "sa", 7, dark ? C.gold : C.mu, { align: "center" });
  const check = (x, y, on) => { doc.setLineWidth(1.1); doc.setLineCap("round"); doc.setDrawColor(on ? C.au : "#B8A894"); if (on) doc.lines([[3, 3], [6.5, -7]], x, y - 2.5, [1, 1], "S"); else doc.line(x + 1, y - 3, x + 8, y - 3); };
  let first = true;
  const page = (color) => { if (!first) doc.addPage(); first = false; bg(color); };

  // 1 · Portada
  page(C.ink);
  if (show("portada")) {
    const hero = await pic(c.portada.photo, 1190, 1684, { posY: 0.25, shade: true });
    if (hero) doc.addImage(hero, "JPEG", 0, 0, W, H, "hero", "FAST");
  }
  T(orph ? "Orpheo" : "El Violín de Ceci", M, 46, "se", 17, C.cr);
  eye(c.portada.eyebrow, M, H - 230, "#E8D3B0");
  font("seI", names.length > 22 ? 46 : 58, C.cr); const nl = doc.splitTextToSize(names, W - 2 * M); doc.text(nl, M, H - 180, { lineHeightFactor: 0.98 });
  let y = H - 180 + (nl.length - 1) * 52 + 30;
  const meta = [q.event_date && Q.fmtDay(q.event_date), q.venue, q.city].filter(Boolean).join("  ·  ");
  if (meta) { T(meta, M, y, "sa", 10, "#F1E6D4"); y += 30; }
  const until = q.event_date ? Q.daysLeft(q.event_date) : null;
  const count = until > 1 ? (wed ? `Faltan ${until} días para su para siempre` : `Faltan ${until} días`) : "";
  if (count) { font("sa", 8.5); const w = doc.getTextWidth(count) + 28; doc.setDrawColor("#8C7B6A"); doc.setLineWidth(0.7); doc.roundedRect(M, y - 13, w, 22, 11, 11, "S"); T(count, M + 14, y + 1.5, "sa", 8.5, C.cr); }
  if (c.portada.credit && show("portada")) T(c.portada.credit, W - 20, H - 16, "sa", 6.5, "#D8CCBC", { align: "right" });

  // 2 · Carta + escuchar
  page();
  if (show("carta")) {
    const ph = await pic(c.carta.photo, 600, 800, { posY: 0.2 });
    doc.setFillColor("#E6D9C5"); doc.rect(M + 12, 72, 186, 248, "F");
    if (ph) doc.addImage(ph, "JPEG", M, 60, 186, 248, "carta", "FAST");
    eye(c.carta.eyebrow, 262, 92);
    const yy = P(q.intro || F(c.carta.text), 262, 116, W - 262 - M, "se", 15.5, C.ink, { lh: 1.32 });
    T(team ? Q.playerName(q) : c.carta.firma || "Ceci", 262, yy + 14, "seI", 22, C.au);
  }
  if (show("video") && (c.video.url || (c.video.songs || []).length)) {
    const y0 = 350; doc.setFillColor(C.ink); doc.rect(0, y0, W, H - y0, "F");
    const vc = c.video.url ? await pic(c.video.cover, 560, 700, { posY: 0.3 }) : null;
    if (vc) { doc.addImage(vc, "JPEG", M, y0 + 50, 200, 250, "vcover", "FAST"); doc.setFillColor(C.cr); doc.circle(M + 100, y0 + 175, 24, "F"); doc.setFillColor(C.ink); doc.triangle(M + 93, y0 + 163, M + 93, y0 + 187, M + 113, y0 + 175, "F");
      font("sa", 7.5, C.cr); doc.textWithLink("Ver el reel de Ceci →", M, y0 + 318, { url: c.video.url }); }
    const x = vc ? 280 : M, w = W - x - M;
    eye(c.video.eyebrow, x, y0 + 64, C.gold);
    let yy = P(F(c.video.title), x, y0 + 94, w, "se", 24, C.cr, { lh: 1.08 });
    yy = P(F(c.video.text), x, yy + 4, w, "sa", 9, C.soft) + 10;
    for (const s of c.video.songs || []) {
      doc.setDrawColor("#5A4A3C"); doc.setLineWidth(0.6); doc.roundedRect(x, yy, w, 38, 8, 8, "S");
      doc.setFillColor(C.gold); doc.circle(x + 20, yy + 19, 9, "F"); doc.setFillColor(C.ink); doc.triangle(x + 17.5, yy + 14.5, x + 17.5, yy + 23.5, x + 24.5, yy + 19, "F");
      T(s.title, x + 38, yy + 17, "saM", 9, C.cr); T(s.moment, x + 38, yy + 29, "sa", 7.5, "#CDBFA9");
      if (s.url) doc.link(x, yy, w, 38, { url: new URL(s.url, "https://elviolindececi.com/").href });
      yy += 46;
    }
    foot(true);
  } else foot();

  // 3 · Galería de parejas
  const gal = show("galeria") ? (c.galeria.items || []).filter((g) => g.photo).slice(0, 6) : [];
  if (gal.length) {
    page();
    eye(c.galeria.eyebrow, M, 70); P(F(c.galeria.title), M, 104, W - 2 * M, "se", 28, C.ink, { lh: 1 });
    const cols = gal.length <= 4 ? 2 : 3, gap = 14, cw = (W - 2 * M - gap * (cols - 1)) / cols, ch = cw * (cols === 2 ? 1.15 : 1.3);
    for (let i = 0; i < gal.length; i++) {
      const g = gal[i], cx = M + (i % cols) * (cw + gap), cy = 136 + Math.floor(i / cols) * (ch + 46);
      const im = await pic(g.photo, Math.round(cw * 2.2), Math.round(ch * 2.2), { posY: 0.3 });
      if (im) doc.addImage(im, "JPEG", cx, cy, cw, ch, "gal" + i, "FAST");
      T(g.names, cx, cy + ch + 18, "seI", 14, C.ink); if (g.credit) T("Foto: " + g.credit, cx, cy + ch + 30, "sa", 6.5, C.mu);
    }
    foot();
  }

  // 4 · Paquetes
  if (opts.length || t.items.length) {
    page();
    eye(c.paquetes.eyebrow, W / 2, 66, C.au, "center");
    T(opts.length > 1 ? F(c.paquetes.title) : xv ? "Tu propuesta" : "Su propuesta", W / 2, 98, "se", 30, C.ink, { align: "center" });
    let y = 112; if (c.paquetes.text && opts.length) y = P(F(c.paquetes.text), W / 2, 120, 400, "sa", 8.5, C.mu, { align: "center" });
    y += 26;
    if (opts.length) {
      const n = Math.min(opts.length, 3), gap = 10, cw = (W - 2 * M - gap * (n - 1)) / n;
      const rows = []; for (let i = 0; i < opts.length; i += 3) rows.push(opts.slice(i, i + 3));
      for (const row of rows) {
        // altura: la del más alto
        const hOf = (o) => { font("sa", 7.6); let h = 152 + (o.instruments.length ? 18 : 0); for (const x of (o.includes.length ? o.includes : [{ t: o.detail }])) h += doc.splitTextToSize(x.t || "", cw - 40).length * 10.5 + 4; return h + 40; };
        const ch = Math.max(...row.map(hOf));
        row.forEach((o, i) => {
          const x = M + i * (cw + gap), ix = x + 14, iw = cw - 28;
          doc.setFillColor(o.featured ? "#FFFDF9" : C.cr); doc.setDrawColor(o.featured ? C.au : C.li); doc.setLineWidth(o.featured ? 1.5 : 0.7); doc.roundedRect(x, y, cw, ch, 10, 10, "FD");
          if (o.featured) { const s = `RECOMENDADA PARA ${you.toUpperCase()}`; font("sa", 5.8); const bw = doc.getTextWidth(s) + s.length * 0.9 + 16; doc.setFillColor(C.au); doc.roundedRect(x + cw / 2 - bw / 2, y - 8, bw, 16, 8, 8, "F"); T(s, x + cw / 2, y + 2.3, "sa", 5.8, C.cr, { align: "center", charSpace: 0.9 }); }
          let yy = y + 24;
          font("sa", 6.5, C.au); doc.text(doc.splitTextToSize(String(Q.lineInfo(o.line).short || "").toUpperCase(), iw), ix, yy, { charSpace: 1 }); yy += 22;
          T(o.tier || o.label, ix, yy, "se", 21, C.ink); yy += 14;
          yy = P(o.scope, ix, yy, iw, "sa", 7.8, C.mu, { lh: 1.3 }) + 10;
          T(Q.fmtMoney(o.amount, cur), ix, yy + 8, "seB", 19, C.ink); yy += 22;
          if (q.deposit_pct) { T(`Seña: ${Q.fmtMoney(Q.depositOf(o.amount, q), cur)}`, ix, yy, "sa", 7.2, C.mu); } yy += 14;
          if (o.instruments.length) { let xx = ix; font("sa", 6.6); for (const s of o.instruments) { const w = doc.getTextWidth(s) + 12; if (xx + w > x + cw - 10) break; doc.setFillColor(C.pa); doc.roundedRect(xx, yy - 8, w, 13, 6.5, 6.5, "F"); T(s, xx + 6, yy + 1, "sa", 6.6, C.au); xx += w + 4; } yy += 18; }
          if (o.includes.length) for (const it of o.includes) { check(ix, yy, it.on); yy = P(it.t, ix + 14, yy, iw - 14, "sa", 7.6, it.on ? C.ink : C.off, { lh: 1.35 }) + 4; }
          else yy = P(o.detail, ix, yy, iw, "sa", 7.6, C.mu, { lh: 1.35 });
          // botón
          const by = y + ch - 30; doc.setLineWidth(0.8); doc.setDrawColor(C.ink);
          if (o.featured) { doc.setFillColor(C.ink); doc.roundedRect(ix, by, iw, 20, 10, 10, "F"); } else doc.roundedRect(ix, by, iw, 20, 10, 10, "S");
          T(`Elegir ${o.tier || ""}`, x + cw / 2, by + 13, "saM", 7.6, o.featured ? C.cr : C.ink, { align: "center" });
          if (url) doc.link(ix, by, iw, 20, { url: Q.whatsappReserve(q, o) });
        });
        y += ch + 18;
      }
    }
    if (t.items.length) {
      const x1 = M + 40, x2 = W - M - 40; doc.setFillColor(C.cr); doc.setDrawColor(C.li); doc.setLineWidth(0.7);
      const h = 50 + t.items.length * 28 + (t.discount ? 30 : 0) + (q.deposit_pct ? 18 : 0); doc.roundedRect(x1 - 18, y, x2 - x1 + 36, h, 10, 10, "FD");
      let yy = y + 22; if (opts.length) { eye("Además, a medida", x1, yy); yy += 18; }
      for (const it of t.items) { T(it.label, x1, yy + 4, "se", 13, C.ink); T(Q.fmtMoney(it.amount, cur), x2, yy + 4, "sa", 9, C.ink, { align: "right" }); yy += 28; }
      if (t.discount) { T("Descuento", x1, yy, "sa", 8.5, C.mu); T("− " + Q.fmtMoney(t.discount, cur), x2, yy, "sa", 8.5, C.mu, { align: "right" }); yy += 18; }
      T("Total", x1, yy + 4, "seB", 17, C.ink); T(Q.fmtMoney(t.total, cur), x2, yy + 4, "seB", 17, C.ink, { align: "right" }); yy += 20;
      if (q.deposit_pct) T(`Seña para reservar (${q.deposit_pct} %): ${Q.fmtMoney(t.deposit, cur)}`, x2, yy, "sa", 8, C.mu, { align: "right" });
      y += h + 18;
    }
    if (show("amedida") && y < H - 150) {
      doc.setLineDashPattern([3, 3], 0); doc.setDrawColor(C.au2); doc.setLineWidth(0.8); doc.setFillColor(C.cr); doc.roundedRect(M, y, W - 2 * M, 96, 10, 10, "FD"); doc.setLineDashPattern([], 0);
      eye(c.amedida.eyebrow, M + 18, y + 22);
      P(F(c.amedida.title), M + 18, y + 42, 270, "se", 13.5, C.ink, { lh: 1.2 });
      let xx = M + 310, yy = y + 30; font("sa", 7.5);
      for (const s of c.amedida.instruments || []) { const w = doc.getTextWidth(s) + 16; if (xx + w > W - M - 14) { xx = M + 310; yy += 20; } doc.setDrawColor("#D9C9B2"); doc.setLineWidth(0.6); doc.roundedRect(xx, yy - 10, w, 16, 8, 8, "S"); T(s, xx + 8, yy + 1, "sa", 7.5, C.ink); xx += w + 5; }
      if (url) { font("saM", 8, C.ink); doc.textWithLink(`${c.amedida.cta || "Pedir una a medida"} →`, M + 310, y + 80, { url: Q.whatsappAsk(q) }); }
      y += 112;
    }
    if (q.valid_until && y < H - 50) T(`Propuesta válida hasta el ${Q.fmtDay(q.valid_until)}`, W / 2, Math.min(y + 6, H - 44), "sa", 8.5, C.au, { align: "center" });
    foot();
  }

  // 5 · Sonido + testimonios
  const eq = show("equipos") ? c.equipos.items || [] : [], ts = show("testimonios") ? (c.testimonios.items || []).slice(0, 3) : [];
  if (eq.length || ts.length) {
    page(); let y = 70;
    if (eq.length) {
      eye(c.equipos.eyebrow, M, y); y = P(F(c.equipos.title), M, y + 32, 300, "se", 26, C.ink, { lh: 1 });
      y = P(F(c.equipos.text), M, y + 2, 360, "sa", 8.5, C.mu) + 12;
      const n = Math.min(eq.length, 4), gap = 10, cw = (W - 2 * M - gap * (n - 1)) / n;
      for (let i = 0; i < n; i++) { const e = eq[i], x = M + i * (cw + gap); doc.setFillColor(C.cr); doc.roundedRect(x, y, cw, 150, 10, 10, "F");
        const im = e.photo ? await pic(e.photo, 300, 220, { fit: "contain", png: true }) : null; if (im) doc.addImage(im, "PNG", x + cw / 2 - 40, y + 14, 80, 58, "eq" + i, "FAST");
        T(e.name, x + cw / 2, y + 92, "saM", 8.5, C.ink, { align: "center" }); P(e.desc, x + cw / 2, y + 106, cw - 20, "sa", 7, C.mu, { align: "center", lh: 1.3 });
        if (e.qty) T(`× ${e.qty}`, x + cw / 2, y + 140, "sa", 7, C.au, { align: "center" }); }
      y += 186;
    }
    if (ts.length) {
      doc.setFillColor(C.pa); doc.rect(0, y - 10, W, H - y + 10, "F"); y += 34;
      eye(c.testimonios.eyebrow, M, y); T(F(c.testimonios.title), M, y + 30, "se", 26, C.ink); y += 56;
      for (const x of ts) { doc.setFillColor(C.iv); font("se", 13); const l = doc.splitTextToSize(x.text, W - 2 * M - 70); const h = l.length * 17 + 46;
        if (y + h > H - 40) break;
        doc.roundedRect(M, y, W - 2 * M, h, 10, 10, "F"); T("“", M + 20, y + 40, "se", 44, C.au2); font("se", 13, C.ink); doc.text(l, M + 52, y + 26, { lineHeightFactor: 1.3 }); T(x.name, M + 52, y + h - 14, "sa", 7.8, C.mu); y += h + 12; }
    }
    foot();
  }

  // 6 · Novios de Ceci + cómo seguimos + cierre
  page(); let yy = 70;
  if (show("vip") && wed && !team) {
    eye(c.vip.eyebrow, M, yy); yy = P(F(c.vip.title), M, yy + 32, 300, "se", 26, C.ink, { lh: 1 });
    yy = P(F(c.vip.text), M, yy + 2, 300, "sa", 8.8, C.mu) + 8;
    for (const b of c.vip.bullets || []) yy = P("·  " + b, M, yy, 300, "sa", 8.8, C.ink) + 2;
    doc.setFillColor(C.ink); doc.roundedRect(380, 64, 170, 150, 10, 10, "F"); eye("Novios de Ceci · Mi boda", 396, 150, C.gold);
    P(names, 396, 172, 140, "se", 17, C.cr, { lh: 1.05 }); if (count) T(count.replace(" para su para siempre", ""), 396, 202, "sa", 7.5, C.soft);
    yy = Math.max(yy, 230) + 26;
  }
  if (Q.obsList(q).length) {
    eye("Observaciones", M, yy); yy += 20;
    for (const o of Q.obsList(q)) yy = P(o, M, yy, W - 2 * M, "sa", 9, C.ink, { lh: 1.45 }) + 4;
    yy += 34;
  }
  if (show("pasos")) {
    doc.setFillColor(C.pa); doc.rect(0, yy - 20, W, 250, "F"); yy += 14;
    eye(c.pasos.eyebrow, M, yy); let ys = yy + 24;
    (c.pasos.items || []).forEach((s, i) => { T(String(i + 1), M, ys + 4, "se", 22, C.au); font("saM", 9, C.ink); const l = doc.splitTextToSize(`${F(s.title)} ${F(s.text)}`, 220); doc.text(l, M + 22, ys, { lineHeightFactor: 1.4 }); ys += l.length * 12.6 + 12; });
    eye("Importante", 320, yy); let yi = yy + 22;
    for (const n of Q.notesList(q)) { doc.setFillColor(C.au2); doc.circle(322, yi - 2.8, 1.5, "F"); yi = P(n, 330, yi, W - 330 - M, "sa", 7.8, "#5A4A3C", { lh: 1.4 }) + 5; }
    yy += Math.max(ys - yy, yi - yy) + 30;
  }
  if (show("cierre")) {
    const top = Math.max(yy + 10, H - 300); doc.setFillColor(C.ink); doc.rect(0, top, W, H - top, "F");
    eye(c.cierre.eyebrow, W / 2, top + 54, C.gold, "center");
    const ttl = q.status === "accepted" ? "¡Fecha reservada! Gracias por elegirnos." : q.event_date ? F(c.cierre.title) : xv ? "Tu fecha todavía puede ser tuya." : "Su fecha todavía está libre.";
    let y2 = P(ttl, W / 2, top + 92, 420, "se", 28, C.cr, { align: "center", lh: 1.05 });
    y2 = P(F(c.cierre.text), W / 2, y2 + 4, 380, "sa", 8.8, C.soft, { align: "center" }) + 18;
    const bw = 170, bx = W / 2 - bw - 6; doc.setFillColor(C.cr); doc.roundedRect(bx, y2, bw, 26, 13, 13, "F"); T("Reservar por WhatsApp", bx + bw / 2, y2 + 16.5, "saM", 8.5, C.ink, { align: "center" }); doc.link(bx, y2, bw, 26, { url: Q.whatsappReserve(q) });
    doc.setDrawColor("#8C7B6A"); doc.setLineWidth(0.8); doc.roundedRect(W / 2 + 6, y2, bw, 26, 13, 13, "S"); T("Ver la propuesta online", W / 2 + 6 + bw / 2, y2 + 16.5, "saM", 8.5, C.cr, { align: "center" }); if (url) doc.link(W / 2 + 6, y2, bw, 26, { url });
    T(`${Q.PHONES}  ·  ${Q.EMAIL}  ·  @elviolindececi`, W / 2, y2 + 52, "sa", 8, C.gold, { align: "center" });
    if (q.valid_until) T(`Propuesta válida hasta el ${Q.fmtDay(q.valid_until)}`, W / 2, y2 + 68, "sa", 7.5, "#B9AA97", { align: "center" });
  } else foot();
  return doc.output("blob");
}
