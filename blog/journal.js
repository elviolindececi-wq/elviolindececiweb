/* The Wedding Journal by Ceci Lezcano — búsqueda, test My Wedding Journey, precio y eventos. */
(function () {
  "use strict";

  // ── Eventos (GA4 G-HW5H8V2SRT vía gtag + Clarity). Solo códigos, nunca datos personales. ──
  function track(name, params) {
    try { if (typeof window.gtag === "function") window.gtag("event", name, params || {}); } catch (e) {}
    try { if (typeof window.clarity === "function") window.clarity("event", name); } catch (e) {}
  }
  window.wjTrack = track;

  // ── Precio del Organizador: USD 27 con NAVIDAD2026 hasta el 31/12/2026 23:59 (PY), después USD 37 ──
  var PROMO_ENDS = Date.UTC(2027, 0, 1, 2, 59, 59);
  if (Date.now() < PROMO_ENDS) {
    document.querySelectorAll("[data-wj-price]").forEach(function (el) {
      el.innerHTML = "USD 27";
      var note = document.createElement("small");
      note.textContent = "Antes USD 37 · cupón NAVIDAD2026 aplicado hasta el 31/12";
      el.closest(".wj-cta-price") && el.closest(".wj-cta-price").appendChild(note);
    });
  }

  // ── Clics en CTA y artículos relacionados ──
  var articleEl = document.querySelector("[data-article-id]");
  var articleId = articleEl ? Number(articleEl.getAttribute("data-article-id")) : null;
  document.addEventListener("click", function (ev) {
    var cta = ev.target.closest("[data-wj-cta]");
    if (cta) track("cta_click", { cta_type: cta.getAttribute("data-wj-cta"), module: cta.getAttribute("data-module") || undefined, article_id: articleId, placement: cta.closest("[data-wj-screen]") ? "journey_result" : "article" });
    var rel = ev.target.closest("[data-wj-related]");
    if (rel) track("related_click", { article_id: articleId, target_id: Number(rel.getAttribute("data-id")) });
    var jl = ev.target.closest("[data-wj-journey-link]");
    if (jl) track("journey_link_click", { article_id: articleId });
  });

  // ── Barra de progreso de lectura (artículos) ──
  var progress = document.querySelector("[data-wj-progress]");
  var body = document.querySelector(".wj-body, .post-body");
  if (progress && body) {
    var done = false;
    var onScroll = function () {
      var r = body.getBoundingClientRect();
      var total = r.height - window.innerHeight * 0.6;
      var pct = Math.max(0, Math.min(1, -r.top / Math.max(total, 1)));
      progress.style.width = (pct * 100).toFixed(1) + "%";
      if (pct >= 0.98 && !done) { done = true; track("article_read", { article_id: articleId }); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ── Compartir ──
  document.addEventListener("click", function (ev) {
    var sh = ev.target.closest("[data-wj-share]");
    if (!sh) return;
    var how = sh.getAttribute("data-wj-share");
    track("article_share", { method: how, article_id: articleId });
    if (how !== "copy") return;
    var url = sh.getAttribute("data-url") || location.href;
    var ok = function () { var t = sh.textContent; sh.textContent = "¡Link copiado!"; setTimeout(function () { sh.textContent = t; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function () { window.prompt("Copiá el link:", url); });
    else window.prompt("Copiá el link:", url);
  });

  var dataEl = document.getElementById("wj-data");
  if (!dataEl) return; // páginas de artículo: listo
  var DATA = JSON.parse(dataEl.textContent);
  var BY_ID = {};
  DATA.articles.forEach(function (a) { BY_ID[a.id] = a; });

  // ── Búsqueda + filtro por capítulo ──
  var search = document.querySelector("[data-wj-search]");
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-wj-chapter]"));
  var empty = document.querySelector("[data-wj-empty]");
  var activeChapter = "all";
  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  var searchTimer = null;
  function applyFilter() {
    var q = norm(search ? search.value.trim() : "");
    var shown = 0;
    document.querySelectorAll(".wj-chapter").forEach(function (sec) {
      var chOk = activeChapter === "all" || sec.getAttribute("data-chapter") === activeChapter;
      var visibleInSec = 0;
      sec.querySelectorAll(".wj-card").forEach(function (card) {
        var a = BY_ID[Number(card.getAttribute("data-id"))];
        var ok = chOk && (!q || norm(a.title + " " + a.excerpt + " " + DATA.chapters[a.chapter]).indexOf(q) !== -1);
        card.hidden = !ok;
        if (ok) { visibleInSec++; shown++; }
      });
      sec.hidden = visibleInSec === 0;
    });
    if (empty) empty.hidden = shown !== 0;
    var catalog = document.querySelector(".wj-catalog");
    if (catalog) catalog.classList.toggle("is-filtering", !!q || activeChapter !== "all");
    return shown;
  }
  document.querySelectorAll("[data-wj-more]").forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener("click", function () {
      var sec = btn.closest(".wj-chapter");
      var open = sec.classList.toggle("is-expanded");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Mostrar menos ↑" : label;
      if (open) track("chapter_expand", { chapter: sec.getAttribute("data-chapter") });
      else sec.scrollIntoView({ block: "start" });
    });
  });
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      activeChapter = chip.getAttribute("data-wj-chapter");
      chips.forEach(function (c) { c.classList.toggle("is-active", c === chip); });
      applyFilter();
      track("chapter_filter", { chapter: activeChapter });
    });
  });
  if (search) search.addEventListener("input", function () {
    var n = applyFilter();
    clearTimeout(searchTimer);
    var len = search.value.trim().length;
    if (len >= 3) searchTimer = setTimeout(function () { track("journal_search", { results: n, query_length: len }); }, 900);
  });

  // ── My Wedding Journey ──
  var STORE_KEY = "wj_journey_v1";
  var DIRECT = { today: "granDia", after: "despues", pro: "pro" };
  var STAGE_BY_Q2 = { start: "inicio", place: "ideas", team: "equipo", ceremony: "altar", music: "banda", reception: "experiencia", final: "cuenta" };
  var PRIORITY = { budget: [4, 12], style: [5, 6], vendors: [13, 9], ceremony: [14, 15], music: [20, 22], guests: [30, 27], timing: [32, 34] };
  var NOT_HIRED = { start: 1, place: 1, team: 1 };

  // Reglas de asignación del documento (deterministas, sin IA ni datos personales).
  function computeRoute(ans) {
    if (DIRECT[ans.q1]) return { key: DIRECT[ans.q1], ids: DATA.routes[DIRECT[ans.q1]].ids.slice() };
    var key = STAGE_BY_Q2[ans.q2] || "inicio";
    var list = [];
    if (ans.q1 === "d2_30" && ans.q2 !== "final") list.push(34);                              // regla 4
    if ((ans.q1 === "m1_5" || ans.q1 === "d2_30") && NOT_HIRED[ans.q2]) list.push(13, 11);   // regla 5
    if (ans.q3 && ans.q3 !== "auto" && PRIORITY[ans.q3]) list = list.concat(PRIORITY[ans.q3]); // regla 3
    list = list.concat(DATA.routes[key].ids);                                                   // regla 2
    var seen = {}, ids = [];
    list.forEach(function (id) { if (!seen[id] && BY_ID[id]) { seen[id] = 1; ids.push(id); } }); // sin duplicados, solo publicados
    return { key: key, ids: ids };
  }
  window.wjComputeRoute = computeRoute; // para pruebas

  var screens = {};
  document.querySelectorAll("[data-wj-screen]").forEach(function (el) { screens[el.getAttribute("data-wj-screen")] = el; });
  if (!screens.quiz) return;
  var questions = Array.prototype.slice.call(screens.quiz.querySelectorAll(".wj-q"));
  var btnNext = screens.quiz.querySelector('[data-wj-action="next"]');
  var btnPrev = screens.quiz.querySelector('[data-wj-action="prev"]');
  var progLabel = screens.quiz.querySelector("[data-wj-progress-label]");
  var progBar = screens.quiz.querySelector("[data-wj-progress-bar]");
  var answers = {}, step = 1, started = false;

  function show(name) {
    Object.keys(screens).forEach(function (k) { screens[k].hidden = k !== name; });
  }
  function totalSteps() { return DIRECT[answers.q1] ? 1 : 3; }
  function renderStep() {
    questions.forEach(function (q) { q.hidden = Number(q.getAttribute("data-q")) !== step; });
    var current = answers["q" + step];
    questions[step - 1].querySelectorAll(".wj-option").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-value") === current ? "true" : "false");
    });
    var total = totalSteps();
    progLabel.textContent = "Pregunta " + step + " de " + total;
    progBar.style.width = Math.round((step / total) * 100) + "%";
    btnPrev.style.visibility = step === 1 ? "hidden" : "visible";
    btnNext.disabled = !current;
    btnNext.textContent = step >= total ? "Ver mi ruta" : "Continuar";
  }
  function start() {
    answers = {}; step = 1; show("quiz"); renderStep();
    if (!started) { track("journey_start", {}); started = true; }
    screens.quiz.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  questions.forEach(function (q) {
    q.addEventListener("click", function (ev) {
      var opt = ev.target.closest(".wj-option");
      if (!opt) return;
      answers["q" + step] = opt.getAttribute("data-value");
      track("journey_answer", { question: "q" + step, answer: answers["q" + step] });
      if (step === 1 && DIRECT[answers.q1]) { delete answers.q2; delete answers.q3; }
      renderStep();
    });
  });
  btnPrev.addEventListener("click", function () { if (step > 1) { step--; renderStep(); } });
  btnNext.addEventListener("click", function () {
    if (!answers["q" + step]) return;
    if (step >= totalSteps()) { finish(); return; }
    step++; renderStep();
  });

  function cardHtml(a, rank) {
    var e = function (s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; };
    return '<a class="wj-card" href="./' + a.slug + '/" data-reco-id="' + a.id + '" data-reco-rank="' + rank + '">' +
      '<span class="wj-card-num">' + (a.id < 10 ? "0" : "") + a.id + "</span>" +
      '<span class="wj-card-chapter">' + e(DATA.chapters[a.chapter]) + "</span>" +
      "<strong>" + e(a.title) + "</strong>" +
      '<span class="wj-card-excerpt">' + e(a.excerpt) + "</span></a>";
  }
  var CTA_HTML = {
    organizer: '<a class="btn" data-wj-cta="organizer" href="https://tu-boda-organizada.vercel.app/?utm_source=blog&utm_medium=organic&utm_campaign=wedding_journal&utm_content=my_wedding_journey" target="_blank" rel="noopener noreferrer">Descubrí el Organizador de Bodas</a>',
    music: '<a class="btn" data-wj-cta="music" href="../#formatos">Diseñemos la banda sonora de tu boda</a>',
    pro: '<a class="btn" data-wj-cta="pro" href="https://wa.me/595985689454" target="_blank" rel="noopener noreferrer">Trabajemos juntos</a>',
    none: ""
  };
  function renderResult(ans, fromSaved) {
    var r = computeRoute(ans);
    var route = DATA.routes[r.key];
    var first = BY_ID[r.ids[0]];
    screens.result.querySelector("[data-wj-result-name]").textContent = "Estás en " + route.name + ".";
    screens.result.querySelector("[data-wj-result-message]").textContent = route.message;
    screens.result.querySelector("[data-wj-result-next]").innerHTML = "<b>Próximo paso:</b> leé primero «" + first.title.replace(/</g, "&lt;") + "».";
    screens.result.querySelector("[data-wj-result-top]").innerHTML = r.ids.slice(0, 3).map(function (id, i) { return cardHtml(BY_ID[id], i + 1); }).join("");
    var more = screens.result.querySelector("[data-wj-result-more]");
    more.innerHTML = r.ids.slice(3).map(function (id, i) { return cardHtml(BY_ID[id], i + 4); }).join("");
    more.hidden = true;
    var expandBtn = screens.result.querySelector('[data-wj-action="expand"]');
    expandBtn.hidden = r.ids.length <= 3;
    screens.result.querySelector("[data-wj-result-cta]").innerHTML = CTA_HTML[route.cta] ? '<div class="wj-result-cta">' + CTA_HTML[route.cta] + "</div>" : "";
    var saved = readSaved();
    screens.result.querySelector("[data-wj-save]").checked = !!saved;
    screens.result.querySelector('[data-wj-action="forget"]').hidden = !saved;
    screens.result.setAttribute("data-route", r.key);
    show("result");
    if (!fromSaved) track("journey_complete", { route: r.key, q1: ans.q1, q2: ans.q2 || null, q3: ans.q3 || null });
    return r;
  }
  window.wjRenderResult = renderResult;
  function finish() {
    renderResult(answers, false);
    if (readSaved()) save(answers);
    screens.result.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Guardado local: solo si la persona lo pide (checkbox) y se puede borrar.
  function readSaved() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch (e) { return null; } }
  function save(ans) { try { localStorage.setItem(STORE_KEY, JSON.stringify(ans)); } catch (e) {} }
  function forget() { try { localStorage.removeItem(STORE_KEY); } catch (e) {} }
  screens.result.querySelector("[data-wj-save]").addEventListener("change", function (ev) {
    if (ev.target.checked) { save(answers.q1 ? answers : lastAnswers); track("journey_saved", {}); }
    else forget();
    screens.result.querySelector('[data-wj-action="forget"]').hidden = !ev.target.checked;
  });
  var lastAnswers = {};

  document.addEventListener("click", function (ev) {
    var act = ev.target.closest("[data-wj-action]");
    if (act) {
      var a = act.getAttribute("data-wj-action");
      if (a === "start" || a === "restart") start();
      if (a === "continue") { var s = readSaved(); if (s) { lastAnswers = s; answers = s; renderResult(s, true); track("journey_continue", {}); } }
      if (a === "expand") { screens.result.querySelector("[data-wj-result-more]").hidden = false; act.hidden = true; track("route_expand", { route: screens.result.getAttribute("data-route") }); }
      if (a === "forget") { forget(); screens.result.querySelector("[data-wj-save]").checked = false; act.hidden = true; var sv = document.querySelector("[data-wj-saved]"); if (sv) sv.hidden = true; }
    }
    var reco = ev.target.closest("[data-reco-id]");
    if (reco) track("recommendation_click", { article_id: Number(reco.getAttribute("data-reco-id")), rank: Number(reco.getAttribute("data-reco-rank")), route: screens.result.getAttribute("data-route") });
  });

  // Al volver: ofrecer continuar o actualizar la etapa
  var savedAns = readSaved();
  if (savedAns && savedAns.q1) {
    var box = document.querySelector("[data-wj-saved]");
    var startActions = document.querySelector("[data-wj-start-actions]");
    if (box) box.hidden = false;
    if (startActions) startActions.hidden = true;
  }
})();

/* Espacio de recuerdos "If I could live it all again…" (artículo 42).
   Sin la casilla de consentimiento, queda solo en el dispositivo (localStorage).
   Con consentimiento, se guarda en Firestore (proyecto el-violin-de-ceci, colección "recuerdos") vía REST.
   Las reglas solo permiten crear; nadie puede leerlo desde el sitio. */
(function () {
  "use strict";
  var box = document.querySelector("[data-wj-memories]");
  if (!box) return;
  var articleId = Number(box.getAttribute("data-wj-memories"));
  var key = "wj-memories-" + articleId;
  var areas = Array.prototype.slice.call(box.querySelectorAll("[data-wj-mem]"));
  var nameInput = box.querySelector("[data-wj-mem-name]");
  var consent = box.querySelector("[data-wj-mem-consent]");
  var saveBtn = box.querySelector("[data-wj-mem-save]");
  var copyBtn = box.querySelector("[data-wj-mem-copy]");
  var status = box.querySelector("[data-wj-mem-status]");
  var started = false;
  var ENDPOINT = "https://firestore.googleapis.com/v1/projects/el-violin-de-ceci/databases/(default)/documents:commit";
  function track(name, params) { if (typeof window.wjTrack === "function") window.wjTrack(name, params); }
  function done(msg) { if (status) status.textContent = msg; }
  function filledCount() { return areas.filter(function (t) { return t.value.trim(); }).length; }
  function refresh() { saveBtn.disabled = !(consent.checked && filledCount() > 0); }

  try {
    var saved = JSON.parse(localStorage.getItem(key) || "{}");
    areas.forEach(function (t) { if (saved[t.getAttribute("data-wj-mem")]) t.value = saved[t.getAttribute("data-wj-mem")]; });
    if (saved.nombre && nameInput) nameInput.value = saved.nombre;
  } catch (e) {}
  function save() {
    var data = {};
    areas.forEach(function (t) { data[t.getAttribute("data-wj-mem")] = t.value; });
    if (nameInput) data.nombre = nameInput.value;
    try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
  }
  areas.concat(nameInput ? [nameInput] : []).forEach(function (t) {
    t.addEventListener("input", function () {
      save(); refresh();
      if (!started) { started = true; track("memories_start", { article_id: articleId }); }
    });
  });
  consent.addEventListener("change", refresh);
  refresh();

  function text() {
    var out = ["If I could live it all again… · Mis recuerdos de boda", ""];
    areas.forEach(function (t) { if (t.value.trim()) out.push(t.getAttribute("data-q"), t.value.trim(), ""); });
    out.push("— The Wedding Journal by Ceci Lezcano · elviolindececi.com");
    return out.join("\n");
  }
  copyBtn.addEventListener("click", function () {
    var filled = filledCount();
    if (!filled) { done("Escribí al menos un recuerdo para poder copiarlo."); areas[0].focus(); return; }
    var value = text();
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = value; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      done(ok ? "¡Copiado! Guardalo en tus notas para leerlo en cada aniversario." : "No se pudo copiar automáticamente: seleccioná el texto y copialo a mano.");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () { done("¡Copiado! Guardalo en tus notas para leerlo en cada aniversario."); }, fallback);
    } else { fallback(); }
    track("memories_copy", { article_id: articleId, answers: filled });
  });

  function randomId() {
    var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", out = "";
    var arr = new Uint8Array(20);
    (window.crypto || window.msCrypto).getRandomValues(arr);
    for (var i = 0; i < arr.length; i++) out += c[arr[i] % c.length];
    return out;
  }
  saveBtn.addEventListener("click", function () {
    if (!consent.checked || !filledCount()) { refresh(); return; }
    var fields = { consentimiento: { booleanValue: true }, articulo: { integerValue: String(articleId) } };
    areas.forEach(function (t, i) { fields["p" + (i + 1)] = { stringValue: t.value.trim().slice(0, 2000) }; });
    var nombre = nameInput ? nameInput.value.trim().slice(0, 80) : "";
    if (nombre) fields.nombre = { stringValue: nombre };
    var body = { writes: [{
      update: { name: "projects/el-violin-de-ceci/databases/(default)/documents/recuerdos/" + randomId(), fields: fields },
      updateTransforms: [{ fieldPath: "creado", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false }
    }] };
    saveBtn.disabled = true; done("Guardando…");
    fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        done("¡Gracias! Tus recuerdos le llegaron a Ceci 🤍");
        saveBtn.querySelector("span").textContent = "Recuerdos compartidos";
        track("memories_share", { article_id: articleId, answers: filledCount() });
      })
      .catch(function () {
        saveBtn.disabled = false;
        done("No pudimos guardarlos ahora. Probá de nuevo en un rato o usá “Copiar mis recuerdos”.");
        track("memories_share_error", { article_id: articleId });
      });
  });
})();
