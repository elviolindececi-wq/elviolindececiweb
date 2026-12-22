// El Violín de Ceci · Novias de Ceci · Tarjeta de bienvenida
// Plantilla determinística: el mismo diseño, medido una sola vez, se dibuja en canvas (PNG) y en PDF.
export const TEMPLATE_VERSION = "2026-12-v9";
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

// ---------- Plantillas (coordenadas de 1080 × 1528)
export const REVIEW = "https://g.page/r/Cfdemfq4x3GZEBM/review";
const SITE = "https://elviolindececi.com/", CECI_WA = "https://wa.me/595985689454";
function frame(ops) {
  ops.push({ k: "rect", x: -40, y: -40, w: W + 80, h: H + 80, fill: C.bg }); // con sangrado
  ops.push({ k: "rect", x: 58, y: 58, w: W - 116, h: H - 116, stroke: C.gold2, lw: 2 });
}
const center = (ops, t, f, px, color, y, extra = {}) => runs(ops, [{ t, f, px, color, ...extra }], W / 2, y);
// Párrafos centrados o a la izquierda; devuelve la Y siguiente.
function para(ops, text, f, px, color, y, { max = 800, lh = px * 1.28, align = "center", x = W / 2 } = {}) {
  for (const l of wrap(text, f, px, max)) { runs(ops, [{ t: l, f, px, color }], align === "center" ? W / 2 : x, y, align); y += lh; }
  return y;
}
// Nombres de la pareja en una línea; si no entran, en dos ("Nombre &" / "Nombre").
function namesLine(ops, n1, n2, y, { f = "serifI", max = 820, big = 66, min = 40, color = C.gold } = {}) {
  const t = `${n1} & ${n2}`;
  let px = big; while (px > min && tw(t, f, px) > max) px--;
  if (tw(t, f, px) <= max) { center(ops, t, f, px, color, y); return y + px * 0.35; }
  px = big; while (px > 30 && Math.max(tw(n1 + " &", f, px), tw(n2, f, px)) > max) px--;
  const l1 = wrap(n1 + " &", f, px, max), l2 = wrap(n2, f, px, max);
  for (const l of [...l1, ...l2]) { center(ops, l, f, px, color, y); y += px * 1.05; }
  return y - px * 1.05 + px * 0.35;
}

// 1 · Bienvenida: se envía al confirmar la reserva.
// Nivel de la boda: Novios de Ceci (toca Ceci) o equipo (toca otra violinista).
let CUR = { team: false, player: "Ceci" };
const EYEBROW = () => (CUR.team ? "ORPHEO · MÚSICA EN VIVO" : "NOVIOS DE CECI · EL VIOLÍN DE CECI");
const SIGN = () => (CUR.team ? `${CUR.player} · Orpheo` : "Ceci.");
const T = (vip, team) => (CUR.team ? team : vip);
function layoutBienvenida(n1, n2) {
  const ops = []; frame(ops);
  center(ops, EYEBROW(), "sansB", 20, C.gold, 140, { track: 0.24 });
  center(ops, "Y así comienza", "serif", 80, C.ink, 238);
  center(ops, T("nuestra historia.", "su banda sonora."), "serif", 80, C.ink, 318);
  let y = namesLine(ops, n1, n2, 412);
  ops.push({ k: "diamond", x: W / 2, y: y + 30, r: 8, fill: C.gold2 });
  y = para(ops, T("Hay fechas que, incluso antes de llegar, ya tienen su propia magia. La de ustedes es una de ellas. Gracias por elegirme para acompañar musicalmente uno de los días más importantes de sus vidas…", `Hay fechas que, incluso antes de llegar, ya tienen su propia magia. La de ustedes es una de ellas. Gracias por elegir a Orpheo: soy ${CUR.player} y voy a tocar en su boda. Juntos vamos a diseñar cada momento…`), "serifI", 36, C.ink, y + 92, { max: 780, lh: 42 });
  center(ops, T("La carta completa los espera en su espacio Novios de Ceci.", "La carta completa los espera en su espacio privado."), "sans", 20, C.gold, y + 16);
  // Parte inferior anclada al pie; el QR toma el espacio que queda (máx. 300).
  const bh = 214, by = H - 120 - 118 - bh;
  const qTop = y + 60, q = Math.max(200, Math.min(300, by - 84 - qTop)), qy = qTop + (by - 84 - qTop - q) / 2;
  ops.push({ k: "qr", x: (W - q) / 2, y: qy, size: q, data: PORTAL, color: C.ink, link: PORTAL });
  center(ops, "elviolindececi.com/mi-boda", "sansB", 24, C.gold, by - 30, { link: PORTAL });
  ops.push({ k: "rect", x: 128, y: by, w: W - 256, h: bh, fill: C.detail });
  const step = (n, t, yy) => runs(ops, [{ t: n + ".   ", f: "serif", px: 26, color: C.gold }, { t, f: "sans", px: 21, color: C.ink }], W / 2, yy);
  step("1", "Escaneen el código QR.", by + 52);
  step("2", "Toquen “Ingresar con Google” con el Gmail", by + 100);
  center(ops, T("que le dieron a Ceci.", "que nos dieron."), "sans", 21, C.ink, by + 130);
  step("3", "Lean su carta y cuéntennos su historia.", by + 178);
  { const sg = CUR.team ? `Con cariño, ${CUR.player}` : "Con cariño, " + SIGN().replace(/\.$/, ""); let sp = 50; while (sp > 30 && tw(sg, "serifI", sp) > 860) sp--; center(ops, sg, "serifI", sp, C.ink, H - 160); }
  if (CUR.team) runs(ops, [{ t: "Orpheo · una marca de El Violín de Ceci · ", f: "sans", px: 17, color: C.gold }, { t: "WhatsApp +595 985 689454", f: "sans", px: 17, color: C.gold, link: CECI_WA }], W / 2, H - 104);
  else runs(ops, [{ t: "WhatsApp +595 985 689454", f: "sans", px: 18, color: C.gold, link: CECI_WA }, { t: " · ", f: "sans", px: 18, color: C.gold }, { t: "elviolindececi.com", f: "sans", px: 18, color: C.gold, link: SITE }], W / 2, H - 104);
  return ops;
}

// 2 · Hoy es el día: la mañana de la boda.
function layoutHoy() {
  const ops = []; frame(ops);
  center(ops, EYEBROW(), "sansB", 20, C.gold, 124, { track: 0.24 });
  center(ops, "Hoy es el día.", "serif", 112, C.ink, 268);
  center(ops, "El comienzo de todos sus para siempre.", "serifI", 44, C.gold, 336);
  ops.push({ k: "diamond", x: W / 2, y: 392, r: 9, fill: C.gold2 });
  let y = 488;
  for (const p of [
    "Después de tantos meses de ilusiones, decisiones y canciones por elegir, por fin llegó ese día que tantas veces imaginaron.",
    "Hoy no necesitan que todo sea perfecto. Solo necesitan mirarse, respirar y permitirse sentir cada instante. Abracen a su gente, disfruten de las pequeñas cosas y no se olviden de buscarse entre tantas miradas.",
    "Cuando suene esa primera nota y se encuentren en el altar, recuerden que todo lo que los trajo hasta acá valió la pena.",
    "Gracias por confiarme la banda sonora de su historia. Es un privilegio acompañarlos en este capítulo que hoy deja de ser un sueño para convertirse en un recuerdo.",
  ]) y = para(ops, p, "serif", 37, C.ink, y, { max: 820, lh: 46 }) + 22;
  center(ops, "Hoy es su día. Vivan cada segundo con el corazón.", "serifI", 39, C.gold, y + 18);
  center(ops, "Con todo mi cariño,", "serifI", 33, C.ink, y + 128);
  { let sp = 72; while (sp > 40 && tw(SIGN(), "serifI", sp) > 860) sp--; center(ops, SIGN(), "serifI", sp, C.gold, y + 210); }
  center(ops, T("elviolindececi.com", "Orpheo · una marca de El Violín de Ceci"), "sans", 19, C.gold, Math.min(y + 282, H - 96), { link: SITE });
  return ops;
}

// 3 · Ayer se casaron: el día siguiente, con el QR de reseñas.
const AYER_TXT = () => [
  ["Después de tantos meses imaginando cómo sería su boda, hoy despiertan con la certeza de que aquello que tanto esperaban ya es parte de su historia."],
  ["Ayer, todas esas conversaciones, decisiones, canciones y pequeños sueños encontraron su lugar. Estuvieron rodeados de su gente favorita, de abrazos sinceros y de emociones que, seguramente, todavía están intentando dimensionar."],
  ["Y qué privilegio el mío haber estado ahí.", "i"],
  ["Gracias por confiarme la banda sonora de un día que nunca se va a repetir. Por permitirme acompañar sus miradas, sus nervios, sus sonrisas y esos instantes en los que las palabras no eran suficientes."],
  ["Hoy, permítanse revivirlo todo. Miren los videos, escuchen sus canciones, cuéntense cómo vivieron cada momento y descubran aquellos detalles que quizás pasaron desapercibidos en medio de tanta emoción."],
  ["Deseo que, dentro de muchos años, cuando vuelvan a escuchar alguna de las melodías de ayer, se miren con la misma complicidad y recuerden por qué se eligieron."],
  ["Que nunca les falten motivos para celebrar, canciones para bailar juntos y ganas de seguir descubriendo la vida de a dos."],
  ["Y que, por más hermosa que haya sido su boda, lo mejor de su historia todavía esté por escribirse."],
  ["Gracias por hacerme parte de un pedacito de sus vidas."],
];
function layoutAyer(n1, n2) {
  // Ajusta el tamaño del texto para que todo entre en la página.
  for (let px = 30; ; px--) {
    const ops = []; frame(ops);
    center(ops, EYEBROW(), "sansB", 18, C.gold, 122, { track: 0.24 });
    center(ops, "Ayer se casaron.", "serif", 92, C.ink, 226);
    center(ops, "Hoy comienza el primer día de todos sus para siempre.", "serifI", 35, C.gold, 284);
    let y = namesLine(ops, n1, n2, 336, { f: "serifI", big: 34, min: 24, max: 800, color: C.ink }) + 52;
    for (const [t, st] of AYER_TXT()) y = para(ops, t, st ? "serifI" : "serif", px, st ? C.gold : C.ink, y, { max: 880, lh: px * 1.3, align: "left", x: 100 }) + px * 0.45;
    runs(ops, [{ t: "Con todo mi cariño,", f: "serifI", px: 30, color: C.ink }], 100, y + 14, "left");
    runs(ops, [{ t: SIGN(), f: "serifI", px: 58, color: C.gold }], 100, y + 76, "left");
    const by = y + 112, bh = 226;
    if (by + bh > H - 92 && px > 22) continue;
    ops.push({ k: "rect", x: 100, y: by, w: W - 200, h: bh, fill: C.detail, r: 16 });
    const q = 178, qx = 126, qy = by + (bh - q) / 2;
    ops.push({ k: "rect", x: qx - 10, y: qy - 10, w: q + 20, h: q + 20, fill: C.paper, r: 6 });
    ops.push({ k: "qr", x: qx, y: qy, size: q, data: REVIEW, color: C.ink, link: REVIEW });
    const tx = qx + q + 40;
    runs(ops, [{ t: "Una última nota", f: "serifI", px: 38, color: C.ink }], tx, by + 62, "left");
    let iy = para(ops, "Cada boda deja una huella en mí. Si quieren compartir cómo vivieron la experiencia de " + T("El Violín de Ceci", "Orpheo") + ", sus palabras significarían muchísimo y podrían inspirar a otras parejas.", "sans", 17, C.ink, by + 96, { max: W - 100 - 30 - tx, lh: 25, align: "left", x: tx });
    runs(ops, [{ t: "Dejar una reseña en Google", f: "sansB", px: 18, color: C.gold, link: REVIEW }], tx, iy + 12, "left");
    runs(ops, [{ t: "Escaneen el QR o toquen el enlace.", f: "sans", px: 15, color: C.gold }], tx, iy + 38, "left");
    return ops;
  }
}

export const PIECES = {
  bienvenida: { label: "Bienvenida", when: "Al confirmar la reserva", dayOffset: null, layout: layoutBienvenida, file: "Bienvenida" },
  hoy: { label: "Hoy es el día", when: "La mañana de la boda", dayOffset: 0, layout: layoutHoy, file: "Hoy-es-el-dia" },
  ayer: { label: "Ayer se casaron", when: "El día siguiente a la boda", dayOffset: 1, layout: layoutAyer, file: "Ayer-se-casaron" },
};
export function tierOf(w) { return { team: w?.violinist === "equipo", player: (w?.violinist === "equipo" && cleanName(w.violinist_name)) || (w?.violinist === "equipo" ? "nuestra violinista" : "Ceci") }; }
export function layout(n1, n2, kind = "bienvenida", tier = null) { CUR = tier || { team: false, player: "Ceci" }; try { return PIECES[kind].layout(cleanName(n1), cleanName(n2)); } finally { CUR = { team: false, player: "Ceci" }; } }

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
  doc.setProperties({ title: meta.title || "Tarjeta de bienvenida · Novias de Ceci", subject: "El Violín de Ceci · Novias de Ceci", author: "El Violín de Ceci", creator: "Panel de Ceci · plantilla " + TEMPLATE_VERSION });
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
export function welcomeMessage(n1, n2, kind = "bienvenida", tier = null) {
  const a = cleanName(n1), b = cleanName(n2), team = !!tier?.team, V = tier?.player || "Ceci";
  const firma = team ? `${V} · Orpheo` : "Ceci";
  if (kind === "hoy") return team ? `¡Hoy es el día, ${a} y ${b}! 🤍

Después de tantos meses de ilusiones, decisiones y canciones por elegir, por fin llegó. Les dejo unas palabras para que lean antes de empezar.

Respiren, mírense y disfruten cada instante. Nos vemos en el altar 🎻

Con todo mi cariño,
${firma}` : `¡Hoy es el día, ${a} y ${b}! 🤍

Después de tantos meses de ilusiones, decisiones y canciones por elegir, por fin llegó. Les dejo unas palabras para que lean antes de empezar.

Respiren, mírense y disfruten cada instante. Nos vemos en el altar 🎻

Con todo mi cariño,
Ceci.`;
  if (kind === "ayer") return `Buen día, ${a} y ${b} 🤍

Ayer se casaron y todavía me emociona haber sido parte. Les escribí unas palabras para este primer día de todos sus para siempre.

Si quieren contar cómo vivieron la experiencia, sus palabras significarían muchísimo y podrían inspirar a otras parejas:

${REVIEW}

Gracias por confiarme la banda sonora de su historia.

Con todo mi cariño,
${firma}${team ? "" : "."}`;
  return team ? `Hola, ${a} y ${b} 🤍

¡Qué alegría que hayan elegido a Orpheo para la música de su boda! Soy ${V} y voy a tocar en su gran día.

Preparamos un espacio privado para ustedes, donde vamos a elegir juntos las canciones, el protocolo de cada entrada y todo lo que nos acompañará camino al gran día:

${PORTAL}

Ingresen con el Gmail que nos compartieron: los espera una carta de bienvenida.

Con cariño,
${firma}
Orpheo, una marca de El Violín de Ceci` : `Hola, ${a} y ${b} 🤍

¡Qué ilusión comenzar esta historia juntos!

Preparé un espacio exclusivo para ustedes, donde vamos a construir la banda sonora de su boda y compartir todo lo que nos acompañará camino al gran día.

Su experiencia Novios de Ceci comienza acá:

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
export function fileBase(n1, n2, kind = "bienvenida") {
  const s = (v) => cleanName(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${PIECES[kind].file}-${s(n1)}-y-${s(n2)}`.slice(0, 90);
}

// ---------- Historia de Instagram (1080 × 1920) con la foto de los novios
export const SW = 1080, SH = 1920;
// view: { zoom: 1–2.5, x: 0–100, y: 0–100 } (punto de la foto que queda centrado)
// Grano de papel determinístico (mismo resultado siempre).
let grainTile = null;
function grain(c, dark) {
  if (!grainTile) {
    grainTile = document.createElement("canvas"); grainTile.width = grainTile.height = 180;
    const g = grainTile.getContext("2d"), d = g.createImageData(180, 180); let x = 2463534242;
    for (let i = 0; i < d.data.length; i += 4) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; const v = (x >>> 0) % 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
  }
  c.save(); c.globalAlpha = dark ? 0.05 : 0.045; c.globalCompositeOperation = dark ? "screen" : "multiply";
  c.fillStyle = c.createPattern(grainTile, "repeat"); c.fillRect(0, 0, SW, SH); c.restore();
}
// Filtro "editorial cálido": mismo tono para cualquier foto (determinístico, igual en todos los navegadores).
const gradeCache = new WeakMap();
function lutFor() {
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const curve = (x) => { const t = x / 255, s = t + 0.08 * Math.sin(Math.PI * (t - 0.5)) * (1 - Math.abs(2 * t - 1)); return 16 + s * 229; }; // negros levantados, luces suaves, leve S
  const R = new Uint8ClampedArray(256), G = new Uint8ClampedArray(256), B = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) { const v = curve(i); R[i] = clamp(v * 1.045 + 3); G[i] = clamp(v * 1.0); B[i] = clamp(v * 0.88 + 4); }
  return { R, G, B };
}
export function gradePhoto(img) {
  if (gradeCache.has(img)) return gradeCache.get(img);
  const k = Math.min(1, 2400 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const c = cv.getContext("2d", { willReadFrequently: true }); c.drawImage(img, 0, 0, w, h);
  const d = c.getImageData(0, 0, w, h), p = d.data, { R, G, B } = lutFor(), SAT = 0.8, ink = [43, 33, 26];
  for (let i = 0; i < p.length; i += 4) {
    let r = p[i], g = p[i + 1], b = p[i + 2];
    const L = 0.299 * r + 0.587 * g + 0.114 * b;
    r = L + (r - L) * SAT; g = L + (g - L) * SAT; b = L + (b - L) * SAT;            // menos saturación
    const sh = Math.pow(1 - L / 255, 2) * 0.28;                                       // sombras hacia chocolate
    r += (ink[0] - r) * sh; g += (ink[1] - g) * sh; b += (ink[2] - b) * sh;
    p[i] = R[r < 0 ? 0 : r > 255 ? 255 : r | 0]; p[i + 1] = G[g < 0 ? 0 : g > 255 ? 255 : g | 0]; p[i + 2] = B[b < 0 ? 0 : b > 255 ? 255 : b | 0];
  }
  c.putImageData(d, 0, 0); gradeCache.set(img, cv); return cv;
}
// Historia a foto completa con texto sobre la foto (variant: "pareja" | "ceci").
export function drawStory(canvas, img, n1, n2, dateLabel, view = { zoom: 1, x: 50, y: 35 }, opts = {}) {
  canvas.width = SW; canvas.height = SH;
  const ceci = opts.variant === "ceci", CREAM = "#F6F0E6";
  const c = canvas.getContext("2d"); c.fontKerning = "none"; c.textBaseline = "alphabetic";
  c.fillStyle = C.ink; c.fillRect(0, 0, SW, SH);
  if (img) {
    // Intensidad del filtro: 0 = foto original, 100 = filtro completo (mezcla de ambas).
    const k = Math.max(0, Math.min(100, opts.filter === "original" ? 0 : opts.intensity ?? 100)) / 100;
    const iw = img.width, ih = img.height, sc = Math.max(SW / iw, SH / ih) * (view.zoom || 1), dw = iw * sc, dh = ih * sc;
    const dx = Math.min(0, Math.max(SW - dw, SW / 2 - dw * (view.x / 100))), dy = Math.min(0, Math.max(SH - dh, SH / 2 - dh * (view.y / 100)));
    if (k < 1) c.drawImage(img, dx, dy, dw, dh);
    if (k > 0) { c.save(); c.globalAlpha = k; c.drawImage(gradePhoto(img), dx, dy, dw, dh); c.restore(); }
  }
  // Velo cálido + oscurecido suave detrás del texto (legible con cualquier foto)
  c.fillStyle = "rgba(43,33,26,.18)"; c.fillRect(0, 0, SW, SH);
  const g = c.createLinearGradient(0, 0, 0, SH);
  g.addColorStop(0, "rgba(43,33,26,.35)"); g.addColorStop(0.22, "rgba(43,33,26,0)"); g.addColorStop(0.36, "rgba(43,33,26,.12)");
  g.addColorStop(0.55, "rgba(43,33,26,.34)"); g.addColorStop(0.82, "rgba(43,33,26,.36)"); g.addColorStop(1, "rgba(43,33,26,.5)");
  c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  const text = (t, f, px, color, y, track = 0, blur = 18) => {
    c.save(); c.font = font(f, px); c.fillStyle = color; c.shadowColor = "rgba(30,22,16,.55)"; c.shadowBlur = blur; c.shadowOffsetY = 2;
    drawTracked(c, { t, x: (SW - tw(t, f, px, track)) / 2, y, px, track }); c.restore();
  };
  const fit = (t, f, px, max, min) => { while (px > min && tw(t, f, px) > max) px--; return px; };
  const date = (dateLabel || "").replace(/\s·\s/g, ".");
  const team = !!opts.team;
  const eb = (ceci ? (team ? "BODA ORPHEO" : "BODA CON CECI") : "RECIÉN CASADOS") + (date ? " · " + date : "");
  text(eb, "sansB", fit(eb, "sansB", 30, 860, 20), CREAM, 792, 0.06);
  const t1 = ceci ? "Ayer sonó" : "La bridal era", t2 = ceci ? "su para siempre." : "terminó.";
  text(t1, "serifB", 116, CREAM, 916); text(t2, "serifI", fit(t2, "serifI", 124, 900, 80), C.gold2, 1040);
  n1 = cleanName(n1); n2 = cleanName(n2);
  const nm = `${n1} & ${n2}`;
  text(nm, "serifI", fit(nm, "serifI", 80, 880, 40), CREAM, 1466);
  if (ceci) {
    const h = (opts.handles || []).map((x) => String(x || "").trim().replace(/^@+/, "")).filter(Boolean).map((x) => "@" + x).join(" · ");
    if (h) text(h, "sansB", fit(h, "sansB", 27, 860, 18), CREAM, 1512, 0.02);
  } else text("y qué banda sonora tuvo.", "serifI", 30, CREAM, 1512);
  const foot = team ? (ceci ? "MÚSICA EN VIVO · ORPHEO by @ELVIOLINDECECI" : "MÚSICA EN VIVO · ORPHEO") : ceci ? "MÚSICA EN VIVO · @ELVIOLINDECECI" : "FUIMOS NOVIOS DE CECI · EL VIOLÍN DE CECI";
  text(foot, "sansB", fit(foot, "sansB", 29, 860, 20), CREAM, 1652, 0.06);
  return canvas;
}
export function storyBlob(canvas) {
  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error("No se pudo crear la historia."))), "image/jpeg", 0.9));
}
// Foto local → imagen lista para dibujar (respeta la orientación de la cámara).
export async function loadPhoto(file) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type || "")) throw new Error("Usá una foto JPG, PNG o WebP.");
  if (file.size > 25 * 1024 * 1024) throw new Error("La foto supera 25 MB.");
  try { return await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch { throw new Error("No se pudo abrir la foto. Probá con un JPG."); }
}

// Registra las tipografías de la marca en un documento jsPDF (para otros PDF, como los presupuestos).
export function registerPdfFonts(doc) {
  for (const [key, [file]] of Object.entries(FONTS)) { doc.addFileToVFS(file, B64(fontBin[file])); doc.addFont(file, "evdc-" + key, "normal"); }
}
export { MONO_D, MONO_W, MONO_H };
