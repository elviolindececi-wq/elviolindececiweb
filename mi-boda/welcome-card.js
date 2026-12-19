// El Violín de Ceci · Novias VIP · Tarjeta de bienvenida
// Plantilla determinística: el mismo diseño, medido una sola vez, se dibuja en canvas (PNG) y en PDF.
export const TEMPLATE_VERSION = "2026-12-v1";
export const PORTAL = "https://elviolindececi.com/mi-boda/";
export const W = 1080, H = 1528; // PNG para WhatsApp
const C = { bg: "#F6F0E6", detail: "#EFE6D8", ink: "#2B211A", gold: "#7A5A35", gold2: "#D9BF98", paper: "#FBF8F2" };
const BASE = new URL("./", import.meta.url).href;
const FONTS = {
  serif: ["CormorantGaramond-Medium.ttf", "EVDC Cormorant", "normal", "500"],
  serifB: ["CormorantGaramond-SemiBold.ttf", "EVDC Cormorant SB", "normal", "600"],
  serifI: ["CormorantGaramond-MediumItalic.ttf", "EVDC Cormorant I", "italic", "500"],
  sans: ["Montserrat-Regular.ttf", "EVDC Montserrat", "normal", "400"],
  sansB: ["Montserrat-SemiBold.ttf", "EVDC Montserrat SB", "normal", "600"],
};
const MONO_D = "M823 758C821 756 810 744 798 732C760 690 691 624 687 623C685 623 683 624 681 626C660 648 633 662 599 671C578 676 549 676 532 671C514 666 505 660 489 645C480 637 478 635 476 636C474 636 469 640 463 645C451 656 439 665 427 674C415 682 387 701 386 701C386 701 384 702 382 704C381 705 378 707 376 708C374 708 370 711 366 713C355 720 337 728 322 734C319 735 314 737 310 738C306 740 301 741 298 742C296 743 291 744 288 745C269 751 238 754 213 754C164 752 130 740 103 713C90 701 80 688 73 674C71 672 70 668 69 666C66 661 61 650 61 646C60 643 59 640 58 638C57 636 56 630 55 625C54 620 53 614 52 611C48 595 48 531 52 510C53 504 54 494 55 488C56 482 57 475 58 473C58 470 60 464 61 459C63 447 67 431 70 425C71 423 72 418 72 416C73 413 74 408 75 406C77 404 78 399 79 396C79 393 81 389 82 387C83 385 84 382 85 380C91 360 122 295 136 272C137 270 139 267 140 265C142 263 143 260 144 258C157 238 203 182 224 162C247 140 286 107 304 96C317 87 338 75 344 73C346 72 348 71 348 71C349 71 355 68 362 65C417 43 461 47 491 76C497 81 509 98 510 103C510 104 511 107 513 110C514 112 515 115 516 118C516 120 517 126 518 131C521 145 521 160 517 181C516 190 514 199 513 201C512 202 511 206 510 209C509 212 507 218 505 223C503 228 501 234 500 236C495 248 470 299 464 309C463 310 460 315 458 320C455 324 451 330 449 334C447 337 444 341 443 343C442 345 440 348 438 350C436 353 434 356 432 358C431 360 428 364 426 367C424 370 419 376 417 380C400 401 385 418 365 434C349 448 348 449 349 461C350 477 358 493 366 498C367 499 370 500 371 501C377 505 381 505 412 506C442 506 443 506 451 508C466 513 479 522 484 532C487 537 486 539 474 550C468 556 461 562 458 565C453 570 451 570 450 566C446 557 444 553 441 552C439 551 430 551 410 551C383 551 382 551 374 549C369 547 364 546 362 545C349 543 326 525 319 512C318 510 317 507 316 506C313 502 307 483 306 477C305 469 305 468 292 469C276 469 266 468 258 464C254 462 251 461 250 461C250 461 247 459 243 456C236 451 226 441 223 435C222 433 221 430 220 429C219 428 217 422 215 416C212 406 212 405 212 388C212 369 213 363 218 349C221 343 225 341 230 345C231 346 233 348 235 348C237 349 241 351 243 352C245 354 248 355 248 355C249 355 252 357 255 359C261 363 261 363 258 374C254 388 257 405 265 415C268 420 278 425 286 425C292 425 307 421 310 418C312 417 314 415 316 414C321 412 325 409 336 399C374 367 409 319 438 261C440 257 442 252 443 250C444 249 446 246 446 244C447 242 448 240 449 239C449 238 451 235 453 231C460 216 463 208 463 207C463 206 464 203 465 201C467 199 468 195 468 192C469 190 470 185 471 181C475 170 476 153 475 141C473 122 462 107 447 100L439 96L425 96C413 96 410 96 404 98C400 100 394 101 391 102C388 103 386 104 385 104C385 104 382 106 379 107C376 107 372 109 369 111C367 112 365 113 364 113C360 113 325 134 309 147C287 163 251 197 230 222C225 228 220 233 219 235C217 236 214 240 211 244C208 248 203 254 201 258C189 273 172 299 163 317C160 322 158 327 157 328C156 330 154 333 154 334C150 342 149 345 147 347C147 348 145 351 144 353C144 355 142 359 140 362C138 366 137 369 137 370C137 370 136 373 135 375C133 377 132 381 131 384C130 386 129 388 129 388C129 389 127 392 126 396C126 399 124 403 123 404C122 406 121 411 119 415C118 419 116 426 114 431C107 455 97 503 95 526C94 540 94 582 95 593C100 634 116 668 139 685C150 694 166 702 175 703C177 704 183 705 186 706C197 710 242 710 254 706C259 705 266 704 270 703C274 702 279 701 282 700C284 699 292 697 298 695C304 692 310 690 312 690C313 689 316 688 318 687C329 683 357 667 371 658C372 657 375 655 377 654C384 650 386 648 392 643C396 641 400 637 402 636C434 614 485 565 525 520C537 506 539 503 539 501C539 500 535 496 530 492C525 489 519 485 518 484C489 462 464 445 438 430C433 427 428 424 426 423C424 421 419 418 415 416C409 413 407 411 407 409C407 408 410 403 427 383C432 376 434 375 440 378C445 381 460 389 466 393C469 395 475 399 479 401C483 404 493 410 500 415C507 421 516 427 520 429C523 431 527 434 529 435C531 437 538 442 544 446C550 451 558 456 561 458C567 463 571 463 575 460C577 457 597 431 602 423C605 419 608 415 609 413C624 394 644 366 658 342C664 334 669 325 671 323C672 321 676 315 679 310C682 305 689 295 694 288C698 280 704 272 706 269C708 264 711 259 716 251C721 244 732 225 739 212C743 205 747 198 748 197C749 196 750 192 752 190C753 188 755 183 757 180C758 178 761 173 762 170C764 168 766 165 766 164C767 163 770 158 775 149C776 146 779 143 780 142C783 140 783 140 787 142C790 144 797 148 803 151C818 159 818 159 817 165C816 168 814 171 813 173C812 174 807 183 802 192C789 217 788 218 782 229C779 234 775 241 774 244C772 246 771 249 770 250C769 250 768 252 767 254C766 257 764 260 763 262C762 263 759 267 758 269C757 271 754 275 752 278C751 281 747 287 744 291C742 295 738 302 736 305C734 308 728 318 723 326C710 348 696 369 684 386C682 389 678 394 676 398C673 402 670 407 669 408C668 409 666 412 665 413C663 417 645 441 638 452C636 454 631 461 626 467C621 474 616 481 614 484C608 491 608 494 613 498C622 506 670 546 671 547C675 548 677 545 680 538C684 529 685 523 685 510C684 499 684 498 680 491C674 478 668 472 660 467C653 463 653 460 658 453C663 445 665 443 670 435C672 431 675 428 675 428C679 426 700 442 710 455C735 486 738 526 717 567C712 578 711 582 714 585C715 587 732 602 759 628C765 633 772 640 775 642C777 645 782 650 785 652C833 702 861 732 861 735C861 737 833 763 830 763C829 763 826 761 823 758ZM589 627C595 625 602 623 604 622C607 621 610 620 610 620C612 620 626 613 633 608C645 600 651 593 649 589C648 587 588 536 582 532C577 529 575 531 560 548C553 557 539 572 530 582C509 603 509 602 520 612C529 621 534 624 543 627C547 628 551 629 552 630C555 631 579 629 589 627Z";
const MONO_W = 912, MONO_H = 816;

// ---------- Carga de dependencias (una sola vez)
let ready = null;
const fontBin = {};
function script(src) {
  return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => ko(new Error("No se pudo cargar " + src)); document.head.append(s); });
}
export function loadDeps() {
  return (ready ||= (async () => {
    await Promise.all([
      window.jspdf ? null : script(BASE + "vendor/jspdf.umd.min.js"),
      window.qrcode ? null : script(BASE + "vendor/qrcode.js"),
      ...Object.values(FONTS).map(async ([file, fam, style, weight]) => {
        const buf = await (await fetch(BASE + "fonts/" + file)).arrayBuffer();
        fontBin[file] = buf;
        const ff = new FontFace(fam, buf, { style, weight });
        await ff.load(); document.fonts.add(ff);
      }),
    ]);
  })().catch((e) => { ready = null; throw e; }));
}

// ---------- Nombres
export const NAME_OK = /^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F\s'’.\-]*$/;
export function cleanName(v) { return String(v || "").replace(/\s+/g, " ").trim(); }
export function nameError(v, label) {
  const n = cleanName(v);
  if (!n) return `Escribí ${label}.`;
  if (n.length > 60) return `${label[0].toUpperCase() + label.slice(1)} tiene más de 60 caracteres.`;
  if (!NAME_OK.test(n)) return `${label[0].toUpperCase() + label.slice(1)}: usá solo letras (con tildes), espacios, apóstrofos, guiones o puntos.`;
  return "";
}

// ---------- Medición
let mctx = null;
function ctxM() { if (!mctx) { mctx = document.createElement("canvas").getContext("2d"); mctx.fontKerning = "none"; } return mctx; }
function font(f, px) { const [, fam, style, weight] = FONTS[f]; return `${style === "italic" ? "italic " : ""}${weight} ${px}px "${fam}"`; }
function tw(text, f, px, track = 0) { const c = ctxM(); c.font = font(f, px); return c.measureText(text).width + track * px * Math.max(text.length - 1, 0); }
function wrap(text, f, px, max) {
  const out = []; let line = "";
  for (const w of text.split(" ")) { const t = line ? line + " " + w : w; if (tw(t, f, px) <= max || !line) line = t; else { out.push(line); line = w; } }
  if (line) out.push(line); return out;
}
// Texto centrado (o alineado a la izquierda) en una o varias piezas de distinto estilo.
function runs(ops, parts, x, y, align = "center") {
  const total = parts.reduce((s, p) => s + tw(p.t, p.f, p.px, p.track || 0), 0);
  let cx = align === "center" ? x - total / 2 : x;
  for (const p of parts) { ops.push({ k: "text", t: p.t, f: p.f, px: p.px, x: cx, y, color: p.color, track: p.track || 0, link: p.link }); cx += tw(p.t, p.f, p.px, p.track || 0); }
  return total;
}

// ---------- Diseño (coordenadas de 1080 × 1528)
export function layout(n1, n2) {
  n1 = cleanName(n1); n2 = cleanName(n2);
  const ops = [], cx = W / 2;
  ops.push({ k: "rect", x: -40, y: -40, w: W + 80, h: H + 80, fill: C.bg }); // con sangrado
  ops.push({ k: "rect", x: 40, y: 40, w: W - 80, h: H - 80, stroke: C.gold2, lw: 2 });
  ops.push({ k: "rect", x: 54, y: 54, w: W - 108, h: H - 108, stroke: C.gold, lw: 1 });
  for (const [x, y] of [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]]) ops.push({ k: "diamond", x, y, r: 7, fill: C.gold2 });

  const mw = 150, mh = mw * MONO_H / MONO_W;
  ops.push({ k: "mono", x: cx - mw / 2, y: 118, w: mw, h: mh, fill: C.gold });
  runs(ops, [{ t: "NOVIAS VIP · PRIVATE WEDDING EXPERIENCE", f: "sansB", px: 17, track: 0.26, color: C.gold }], cx, 304);
  runs(ops, [{ t: "Bienvenidos", f: "serifI", px: 54, color: C.gold }], cx, 392);

  // Nombres: una línea si entran con buen tamaño; si no, apilados (nombre, &, nombre) dentro del mismo espacio.
  const MAXW = 840, TOP = 436, BOX = 180;
  const one = (px) => tw(n1, "serif", px) + tw(" & ", "serifI", px) + tw(n2, "serif", px);
  let px = 108; while (px > 68 && one(px) > MAXW) px -= 1;
  if (one(px) <= MAXW) {
    runs(ops, [{ t: n1, f: "serif", px, color: C.ink }, { t: " & ", f: "serifI", px, color: C.gold }, { t: n2, f: "serif", px, color: C.ink }], cx, TOP + BOX / 2 + px * 0.3);
  } else {
    // Posiciones relativas: líneas de nombre separadas por "lh"; el "&" ocupa su propio renglón.
    const plan = (p) => {
      const L1 = wrap(n1, "serif", p, MAXW), L2 = wrap(n2, "serif", p, MAXW), lh = p * 1.0, ga = p * 0.82, items = []; let y = 0;
      L1.forEach((t, i) => { if (i) y += lh; items.push({ t, y, f: "serif", px: p, color: C.ink }); });
      y += ga; items.push({ t: "&", y: y - p * 0.12, f: "serifI", px: Math.round(p * 0.72), color: C.gold });
      L2.forEach((t, i) => { y += i ? lh : ga; items.push({ t, y, f: "serif", px: p, color: C.ink }); });
      return { items, h: p * 0.68 + y + p * 0.24, ok: [...L1, ...L2].every((l) => tw(l, "serif", p) <= MAXW) };
    };
    let p2 = 80, pl = plan(p2);
    while (p2 > 34 && (pl.h > BOX || !pl.ok)) pl = plan(--p2);
    const y0 = TOP + (BOX - pl.h) / 2 + p2 * 0.68;
    for (const it of pl.items) runs(ops, [{ t: it.t, f: it.f, px: it.px, color: it.color }], cx, y0 + it.y);
  }
  const sh = (v) => v;

  ops.push({ k: "line", x1: cx - 150, y1: sh(650), x2: cx - 16, y2: sh(650), stroke: C.gold2, lw: 1.5 });
  ops.push({ k: "line", x1: cx + 16, y1: sh(650), x2: cx + 150, y2: sh(650), stroke: C.gold2, lw: 1.5 });
  ops.push({ k: "diamond", x: cx, y: sh(650), r: 6, fill: C.gold });

  let y = sh(730);
  for (const l of wrap("¡Qué ilusión comenzar esta historia juntos! Preparé un espacio exclusivo para ustedes, donde vamos a construir la banda sonora de su boda.", "serif", 36, 800)) { runs(ops, [{ t: l, f: "serif", px: 36, color: C.ink }], cx, y); y += 50; }
  y += 10;
  for (const l of wrap("Adentro los espera una pequeña sorpresa que preparé especialmente para ustedes.", "serifI", 33, 760)) { runs(ops, [{ t: l, f: "serifI", px: 33, color: C.gold }], cx, y); y += 46; }

  // Panel con QR
  const py = Math.max(y + 34, sh(1010)), ph = 262, px0 = 140, pw = W - 280;
  ops.push({ k: "rect", x: px0, y: py, w: pw, h: ph, fill: C.detail, stroke: C.gold2, lw: 1.5, r: 18 });
  const q = 214, qx = px0 + 26, qy = py + (ph - q) / 2;
  ops.push({ k: "rect", x: qx, y: qy, w: q, h: q, fill: C.paper, r: 8 });
  ops.push({ k: "qr", x: qx + 14, y: qy + 14, size: q - 28, data: PORTAL, color: C.ink, link: PORTAL });
  const tx = qx + q + 34;
  runs(ops, [{ t: "SU EXPERIENCIA COMIENZA ACÁ", f: "sansB", px: 15, track: 0.2, color: C.gold }], tx, py + 62, "left");
  runs(ops, [{ t: "elviolindececi.com/mi-boda", f: "serifB", px: 36, color: C.ink, link: PORTAL }], tx, py + 112, "left");
  ops.push({ k: "line", x1: tx, y1: py + 132, x2: tx + 60, y2: py + 132, stroke: C.gold2, lw: 1.5 });
  let iy = py + 170;
  for (const l of wrap("Escaneen el código o entren al enlace e ingresen con el Gmail que me compartieron.", "sans", 19, px0 + pw - tx - 26)) { runs(ops, [{ t: l, f: "sans", px: 19, color: C.ink }], tx, iy, "left"); iy += 29; }

  // Firma
  const fy = py + ph + 72;
  runs(ops, [{ t: "Con cariño,", f: "serifI", px: 34, color: C.ink }], cx, fy);
  runs(ops, [{ t: "Ceci", f: "serifI", px: 62, color: C.gold }], cx, fy + 62);
  runs(ops, [{ t: "EL VIOLÍN DE CECI", f: "sansB", px: 14, track: 0.32, color: C.gold }], cx, Math.min(fy + 112, H - 78));
  return ops;
}

// ---------- Canvas
function rr(c, x, y, w, h, r) { c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
function qrModules(data) { const q = window.qrcode(0, "H"); q.addData(data); q.make(); const n = q.getModuleCount(); return { n, dark: (r, c) => q.isDark(r, c) }; }
export function drawCanvas(canvas, ops, scale = 1) {
  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const c = canvas.getContext("2d"); c.setTransform(scale, 0, 0, scale, 0, 0); c.fontKerning = "none"; c.textBaseline = "alphabetic";
  for (const o of ops) {
    if (o.k === "rect") { rr(c, o.x, o.y, o.w, o.h, o.r); if (o.fill) { c.fillStyle = o.fill; c.fill(); } if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.lw; c.stroke(); } }
    else if (o.k === "line") { c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); c.strokeStyle = o.stroke; c.lineWidth = o.lw; c.stroke(); }
    else if (o.k === "diamond") { c.beginPath(); c.moveTo(o.x, o.y - o.r); c.lineTo(o.x + o.r, o.y); c.lineTo(o.x, o.y + o.r); c.lineTo(o.x - o.r, o.y); c.closePath(); c.fillStyle = o.fill; c.fill(); }
    else if (o.k === "mono") { c.save(); c.translate(o.x, o.y); c.scale(o.w / MONO_W, o.h / MONO_H); c.fillStyle = o.fill; c.fill(new Path2D(MONO_D), "evenodd"); c.restore(); }
    else if (o.k === "qr") { const { n, dark } = qrModules(o.data), m = o.size / n; c.fillStyle = o.color; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (dark(r, k)) c.fillRect(o.x + k * m, o.y + r * m, m + 0.4, m + 0.4); }
    else if (o.k === "text") { c.font = font(o.f, o.px); c.fillStyle = o.color; drawTracked(c, o); }
  }
  return canvas;
}
function drawTracked(c, o) {
  if (!o.track) return c.fillText(o.t, o.x, o.y);
  let x = o.x; for (const ch of o.t) { c.fillText(ch, x, o.y); x += c.measureText(ch).width + o.track * o.px; }
}
export async function pngBlob(ops) {
  const cv = drawCanvas(document.createElement("canvas"), ops, 1);
  return new Promise((ok, ko) => cv.toBlob((b) => (b ? ok(b) : ko(new Error("No se pudo crear la imagen."))), "image/png"));
}

// ---------- PDF A5 vertical con 3 mm de sangrado
const B64 = (buf) => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
function monoOps(x0, y0, sx, sy) {
  const out = [], toks = MONO_D.match(/[MLCZ]|-?\d*\.?\d+/g); let i = 0, cmd = "";
  const P = () => [x0 + +toks[i++] * sx, y0 + +toks[i++] * sy];
  while (i < toks.length) {
    if (/[MLCZ]/.test(toks[i])) cmd = toks[i++];
    if (cmd === "M") out.push({ op: "m", c: P() }); else if (cmd === "L") out.push({ op: "l", c: P() });
    else if (cmd === "C") out.push({ op: "c", c: [...P(), ...P(), ...P()] }); else if (cmd === "Z") { out.push({ op: "h", c: [] }); cmd = ""; }
  }
  return out;
}
export function pdfBlob(ops, meta = {}) {
  const { jsPDF } = window.jspdf, bleed = 3, TW = 148, TH = 210;
  const doc = new jsPDF({ unit: "mm", format: [TW + 2 * bleed, TH + 2 * bleed], orientation: "portrait", compress: true, putOnlyUsedFonts: true });
  const k = TW / W, ox = bleed, oy = bleed + (TH - H * k) / 2, X = (v) => ox + v * k, Y = (v) => oy + v * k, PT = (px) => px * k * 72 / 25.4;
  for (const [key, [file]] of Object.entries(FONTS)) { doc.addFileToVFS(file, B64(fontBin[file])); doc.addFont(file, "evdc-" + key, "normal"); }
  doc.setProperties({ title: meta.title || "Tarjeta de bienvenida · Novias VIP", subject: "El Violín de Ceci · Novias VIP", author: "El Violín de Ceci", creator: "Panel de Ceci · plantilla " + TEMPLATE_VERSION });
  const mm2pt = 72 / 25.4, ph = (TH + 2 * bleed) * mm2pt, ctx = doc.getPageInfo(1).pageContext;
  ctx.bleedBox = { bottomLeftX: 0, bottomLeftY: 0, topRightX: (TW + 2 * bleed) * mm2pt, topRightY: ph };
  ctx.trimBox = { bottomLeftX: bleed * mm2pt, bottomLeftY: bleed * mm2pt, topRightX: (TW + bleed) * mm2pt, topRightY: (TH + bleed) * mm2pt };
  for (const o of ops) {
    if (o.k === "rect") {
      const x = Math.max(X(o.x), o.x < 0 ? 0 : X(o.x)), y = o.y < 0 ? 0 : Y(o.y);
      const w = o.x < 0 ? TW + 2 * bleed : o.w * k, h = o.y < 0 ? TH + 2 * bleed : o.h * k;
      const style = o.fill && o.stroke ? "FD" : o.fill ? "F" : "S";
      if (o.fill) doc.setFillColor(o.fill); if (o.stroke) { doc.setDrawColor(o.stroke); doc.setLineWidth(o.lw * k); }
      if (o.r) doc.roundedRect(x, y, w, h, o.r * k, o.r * k, style); else doc.rect(x, y, w, h, style);
    } else if (o.k === "line") { doc.setDrawColor(o.stroke); doc.setLineWidth(o.lw * k); doc.line(X(o.x1), Y(o.y1), X(o.x2), Y(o.y2)); }
    else if (o.k === "diamond") { doc.setFillColor(o.fill); doc.lines([[o.r * k, o.r * k], [-o.r * k, o.r * k], [-o.r * k, -o.r * k]], X(o.x), Y(o.y - o.r), [1, 1], "F", true); }
    else if (o.k === "mono") { doc.setFillColor(o.fill); doc.path(monoOps(X(o.x), Y(o.y), o.w / MONO_W * k, o.h / MONO_H * k)); doc.fillEvenOdd(); }
    else if (o.k === "qr") {
      const { n, dark } = qrModules(o.data), m = o.size / n * k; doc.setFillColor(o.color);
      for (let r = 0; r < n; r++) { let s = -1; for (let c2 = 0; c2 <= n; c2++) { const d = c2 < n && dark(r, c2); if (d && s < 0) s = c2; if (!d && s >= 0) { doc.rect(X(o.x) + s * m, Y(o.y) + r * m, (c2 - s) * m, m, "F"); s = -1; } } }
      if (o.link) doc.link(X(o.x), Y(o.y), o.size * k, o.size * k, { url: o.link });
    } else if (o.k === "text") {
      doc.setFont("evdc-" + o.f, "normal"); doc.setFontSize(PT(o.px)); doc.setTextColor(o.color);
      if (o.track) { const c = ctxM(); c.font = font(o.f, o.px); let x = o.x; for (const ch of o.t) { doc.text(ch, X(x), Y(o.y), { baseline: "alphabetic" }); x += c.measureText(ch).width + o.track * o.px; } }
      else doc.text(o.t, X(o.x), Y(o.y), { baseline: "alphabetic" });
      if (o.link) { const w = tw(o.t, o.f, o.px, o.track); doc.link(X(o.x), Y(o.y - o.px * 0.8), w * k, o.px * k, { url: o.link }); }
    }
  }
  return doc.output("blob");
}

// ---------- Mensaje y WhatsApp
export function welcomeMessage(n1, n2) {
  return `Hola, ${cleanName(n1)} y ${cleanName(n2)} 🤍

¡Qué ilusión comenzar esta historia juntos!

Preparé un espacio exclusivo para ustedes, donde vamos a construir la banda sonora de su boda y compartir todo lo que nos acompañará camino al gran día.

Su experiencia Novias VIP comienza acá:

${PORTAL}

Ingresen con el Gmail que me compartieron para descubrir una pequeña sorpresa que preparé especialmente para ustedes.

Con cariño,
Ceci.`;
}
// "0981 123 456" → 595981123456 (Paraguay por defecto); "+54 9 11…" se respeta.
export function waNumber(phone) {
  let d = String(phone || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2); else if (d.startsWith("0")) d = "595" + d.slice(1);
  return d.length >= 10 && d.length <= 15 ? d : "";
}
export function waLink(phone, text) { const n = waNumber(phone); return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : ""; }
export function fileBase(n1, n2) {
  const s = (v) => cleanName(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `Bienvenida-${s(n1)}-y-${s(n2)}`.slice(0, 90);
}
