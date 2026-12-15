const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');

if (navToggle && navMenu) {
  navToggle.addEventListener('click', () => {
    const open = navMenu.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
  });

  navMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.18 });

  revealItems.forEach(el => observer.observe(el));
} else {
  revealItems.forEach(el => el.classList.add('visible'));
}

// Eventos a GA4 (G-HW5H8V2SRT vía gtag) y Clarity
function trackSite(name, params) {
  try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) {}
  try { if (typeof window.clarity === 'function') window.clarity('event', name); } catch (e) {}
}

// Música: solo suena si la persona toca "Escuchar a Ceci" (sin autoplay ni precarga).
const siteMusic = document.getElementById('siteMusic');
const musicToggle = document.getElementById('musicToggle');
if (siteMusic && musicToggle) {
  siteMusic.volume = 0.35;
  const icon = musicToggle.querySelector('.music-toggle-icon');
  const label = musicToggle.querySelector('.music-toggle-label');
  const render = (playing) => {
    musicToggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
    musicToggle.classList.toggle('is-playing', playing);
    icon.textContent = playing ? '❚❚' : '▶';
    label.textContent = playing ? 'Pausar música' : 'Escuchar a Ceci';
  };
  musicToggle.addEventListener('click', () => {
    if (siteMusic.paused) {
      const p = siteMusic.play();
      if (p && typeof p.catch === 'function') p.catch(() => render(false));
      render(true);
      trackSite('music_play');
    } else {
      siteMusic.pause();
      render(false);
      trackSite('music_pause');
    }
  });
  siteMusic.addEventListener('pause', () => render(false));
  siteMusic.addEventListener('play', () => render(true));
}

// Barra de disponibilidad: aparece después del Hero y se oculta al llegar a Contacto.
// (el HTML de la barra está después de este script, por eso espera a DOMContentLoaded)
function initContactSticky() {
  const sticky = document.getElementById('contactSticky');
  const hero = document.querySelector('.hero');
  const contact = document.getElementById('contacto');
  if (!sticky || !hero) return;
  sticky.hidden = false;
  const update = () => {
    const pastHero = hero.getBoundingClientRect().bottom < 0;
    const atContact = contact && contact.getBoundingClientRect().top < window.innerHeight * 0.9;
    const show = pastHero && !atContact;
    sticky.classList.toggle('is-visible', show);
    document.body.classList.toggle('has-contact-sticky', show);
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initContactSticky);
else initContactSticky();

// Precio del organizador: USD 27 con NAVIDAD2026 hasta el 31/12/2026 23:59 (Paraguay), después USD 37.
(function () {
  const el = document.querySelector('[data-org-price]');
  if (!el) return;
  if (Date.now() < Date.UTC(2027, 0, 1, 2, 59, 59)) {
    el.innerHTML = 'USD 27 <s>USD 37</s>';
    const small = el.parentElement.querySelector('small');
    if (small) small.textContent = 'Cupón NAVIDAD2026 hasta el 31/12 · pago único · garantía de 7 días';
  }
})();

// Clics en los llamados principales
document.addEventListener('click', (ev) => {
  const cta = ev.target.closest('[data-cta]');
  if (cta) trackSite('site_cta_click', { cta: cta.getAttribute('data-cta') });
});

// Medición de clics hacia Hotmart en Microsoft Clarity
(function () {
  const checkoutLinks = document.querySelectorAll('a[href*="pay.hotmart.com"]');

  checkoutLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const ctaName = link.dataset.hotmartCta || 'checkout_hotmart';

      if (typeof window.clarity === 'function') {
        window.clarity('event', `click_${ctaName}`);
      }
    });
  });
})();


// Mantener visible la barra sticky del Sistema durante toda la experiencia
(function () {
  const sticky = document.querySelector('.kit-v32-sticky');
  if (!sticky) return;
  sticky.classList.add('is-visible');
})();




// v35 · Interacciones minimalistas de Tu Boda Organizada
(function () {
  function ensureMusicStarted() {
    if (!siteMusic) return;
    if (!siteMusic.paused) return;

    const playPromise = siteMusic.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }

  function trackInteraction(name, value) {
    if (typeof window.clarity === 'function') {
      window.clarity('event', name);
      if (value) window.clarity('set', name, value);
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: name,
      value: value || ''
    });
  }

  function activateWithKeyboard(element, handler) {
    element.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handler(event);
      }
    });
  }

  const painCards = document.querySelectorAll('.kit-v34-choice');
  const painResult = document.querySelector('[data-pain-result]');
  const selectedPains = new Set();

  const defaultPainText = 'Elegí una o más situaciones para ver cómo la plataforma te ayuda.';

  function updatePainResult(lastCard) {
    if (!painResult) return;

    if (!selectedPains.size) {
      painResult.classList.remove('is-active');
      painResult.innerHTML = `<p>${defaultPainText}</p>`;
      return;
    }

    const solution = lastCard?.dataset.solution || 'La plataforma fue creada para ayudarte a ordenar la boda con más claridad.';
    const count = selectedPains.size;

    painResult.classList.add('is-active');

    if (count >= 2) {
      painResult.innerHTML = `
        <p><strong>Parece que esta plataforma puede ayudarte con ${count} desafíos.</strong> ${solution} <a href="#sistema-incluye">Ver qué incluye ↓</a></p>
      `;
    } else {
      painResult.innerHTML = `<p><strong>Esto tiene solución.</strong> ${solution}</p>`;
    }
  }

  painCards.forEach((card) => {
    const handler = () => {
      const key = card.dataset.pain || card.textContent.trim();

      if (card.classList.contains('is-selected')) {
        card.classList.remove('is-selected');
        selectedPains.delete(key);
      } else {
        card.classList.add('is-selected', 'kit-v34-interaction-pulse');
        selectedPains.add(key);
        setTimeout(() => card.classList.remove('kit-v34-interaction-pulse'), 450);
      }

      ensureMusicStarted();
      updatePainResult(card);
      trackInteraction('interaccion_dolor_sistema', key);
    };

    card.addEventListener('click', handler);
    activateWithKeyboard(card, handler);
  });

  const modules = document.querySelectorAll('.kit-v34-module');
  const moduleProgress = document.querySelector('[data-module-progress]');
  const openedModules = new Set();

  function updateModuleProgress() {
    if (!moduleProgress) return;

    const total = modules.length;
    const opened = openedModules.size;

    if (!opened) {
      moduleProgress.textContent = 'Tocá cada módulo para descubrir cómo te ayuda antes de ir al checkout.';
      return;
    }

    if (opened < total) {
      moduleProgress.textContent = `Ya descubriste ${opened} de ${total} módulos del sistema.`;
      return;
    }

    moduleProgress.textContent = 'Ya viste todo lo que incluye. Ahora podés acceder a la plataforma completa.';
  }

  modules.forEach((moduleCard) => {
    const handler = () => {
      const key = moduleCard.dataset.module || moduleCard.textContent.trim();
      const wasOpen = moduleCard.classList.contains('is-open');

      modules.forEach((item) => {
        if (item !== moduleCard) item.classList.remove('is-open');
      });

      moduleCard.classList.toggle('is-open', !wasOpen);
      moduleCard.classList.add('kit-v34-interaction-pulse');
      setTimeout(() => moduleCard.classList.remove('kit-v34-interaction-pulse'), 450);

      if (!wasOpen) openedModules.add(key);

      ensureMusicStarted();
      updateModuleProgress();
      trackInteraction('interaccion_modulo_sistema', key);
    };

    moduleCard.addEventListener('click', handler);
    activateWithKeyboard(moduleCard, handler);
  });
})();
