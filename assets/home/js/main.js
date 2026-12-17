(function () {
  'use strict';

  // Eventos a GA4 y Clarity (se activan solo si los scripts están cargados)
  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) {}
    try { if (typeof window.clarity === 'function') window.clarity('event', name); } catch (e) {}
  }

  // Header con borde al hacer scroll
  var header = document.querySelector('.header');
  var onScrollHeader = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  // Menú móvil
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('navMenu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('menu-open', open);
  }
  toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // Aparición suave
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('visible'); });
  }

  // Testimonios: carrusel con puntos y avance automático
  var slides = document.querySelectorAll('.t-slide');
  var dots = document.querySelectorAll('.t-dots button');
  var current = 0, timer;
  function show(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle('is-active', k === current); s.setAttribute('aria-hidden', k !== current); });
    dots.forEach(function (d, k) { d.setAttribute('aria-selected', String(k === current)); });
  }
  function auto() { clearInterval(timer); timer = setInterval(function () { show(current + 1); }, 7000); }
  dots.forEach(function (d, k) { d.addEventListener('click', function () { show(k); auto(); }); });
  if (slides.length) { show(0); if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) auto(); }

  // Música: solo suena si la persona la activa (botón en el header, visible en todas las secciones)
  var music = document.getElementById('siteMusic');
  var mBtns = document.querySelectorAll('[data-music]');
  if (music && mBtns.length) {
    music.volume = 0.35;
    var render = function (playing) {
      mBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', playing ? 'true' : 'false');
        b.classList.toggle('is-playing', playing);
        var l = b.querySelector('.music-label');
        if (l) l.textContent = b.classList.contains('music-mini') ? (playing ? 'Pausar música' : 'Escuchar a Ceci') : (playing ? 'Pausar música' : 'Escuchar a Ceci');
      });
    };
    mBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (music.paused) {
          var p = music.play();
          if (p && p.catch) p.catch(function () { render(false); });
          render(true); track('music_play');
        } else { music.pause(); render(false); track('music_pause'); }
      });
    });
    music.addEventListener('pause', function () { render(false); });
    music.addEventListener('play', function () { render(true); });
  }

  // Menú "Más" del header
  var moreBtn = document.getElementById('navMoreBtn');
  var morePanel = document.getElementById('navMorePanel');
  if (moreBtn && morePanel) {
    var setMore = function (open) { moreBtn.setAttribute('aria-expanded', String(open)); morePanel.classList.toggle('open', open); };
    moreBtn.addEventListener('click', function (e) { e.stopPropagation(); setMore(moreBtn.getAttribute('aria-expanded') !== 'true'); });
    morePanel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMore(false); }); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.nav-more')) setMore(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMore(false); });
  }

  // Barra de disponibilidad: aparece después del hero y se oculta en Contacto
  var sticky = document.getElementById('stickyCta');
  var hero = document.querySelector('.hero');
  var contact = document.getElementById('contacto');
  if (sticky && hero) {
    var upd = function () {
      var show = hero.getBoundingClientRect().bottom < 0 &&
        !(contact && contact.getBoundingClientRect().top < window.innerHeight * 0.9);
      sticky.classList.toggle('is-visible', show);
      document.body.classList.toggle('has-sticky', show);
    };
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  // Precio del organizador: USD 27 con NAVIDAD2026 hasta el 31/12/2026 23:59 (Paraguay)
  var price = document.querySelector('[data-org-price]');
  var note = document.querySelector('[data-org-note]');
  if (price && Date.now() < Date.UTC(2027, 0, 1, 2, 59, 59)) {
    price.innerHTML = 'USD 27 <s>USD 37</s>';
    if (note) note.textContent = 'Cupón NAVIDAD2026 hasta el 31/12 · pago único · garantía de 7 días';
  }

  // Clics en llamados principales
  document.addEventListener('click', function (ev) {
    var cta = ev.target.closest('[data-cta]');
    if (cta) track('site_cta_click', { cta: cta.getAttribute('data-cta') });
  });

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();

/* Botón "Volver arriba": aparece al bajar */
(function () {
  var b = document.getElementById('toTop');
  if (!b) return;
  var on = false;
  function check() {
    var show = window.scrollY > 700;
    if (show !== on) { on = show; b.classList.toggle('is-visible', show); }
  }
  window.addEventListener('scroll', check, { passive: true });
  check();
  b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
})();
