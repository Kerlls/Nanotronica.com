const WHATSAPP_NUMBER = '50670041155';
const PRIVACY_POLICY_VERSION = '2026-12-05';
const safeStorage = {
  get(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { window.localStorage.setItem(key, value); } catch { /* storage blocked: preference not persisted */ } },
};

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentLanguage = safeStorage.get('cn-language') === 'en' ? 'en' : 'es';
let englishCopy = null; // filled by i18n-en.js, loaded only when English is chosen
const t = (es, en) => (currentLanguage === 'en' ? en : es);

/* Mobile menu */
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
menuToggle?.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  navLinks?.classList.toggle('is-open', !isOpen);
});
navLinks?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuToggle?.setAttribute('aria-expanded', 'false');
    navLinks.classList.remove('is-open');
  });
});

document.querySelectorAll('.current-year').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

/* Settings menu: theme and language (the inline <head> script applies the saved theme before first paint) */
if (safeStorage.get('cn-theme') === 'dark') root.dataset.theme = 'dark';

document.querySelectorAll('.nav-shell').forEach((navShell) => {
  const settingsMenu = document.createElement('div');
  settingsMenu.className = 'settings-menu';

  const settingsToggle = document.createElement('button');
  settingsToggle.className = 'settings-toggle';
  settingsToggle.type = 'button';
  settingsToggle.setAttribute('aria-expanded', 'false');
  settingsToggle.setAttribute('aria-controls', 'settings-panel');
  settingsToggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.75 1.8 1.45 2.3-.2 1 2.1 2.1 1 .2 2.3L20.85 12l-1.45 1.8-.2 2.3-2.1 1-1 2.1-2.3-.2L12 20.45l-1.8-1.45-2.3.2-1-2.1-2.1-1-.2-2.3L3.15 12l1.45-1.8.2-2.3 2.1-1 1-2.1 2.3.2L12 2.75Z"/><circle cx="12" cy="12" r="3.25"/></svg>';

  const settingsPanel = document.createElement('div');
  settingsPanel.className = 'settings-panel';
  settingsPanel.id = 'settings-panel';
  settingsPanel.hidden = true;

  const closePanel = () => {
    settingsToggle.setAttribute('aria-expanded', 'false');
    settingsPanel.hidden = true;
  };
  settingsToggle.addEventListener('click', () => {
    const isOpen = settingsToggle.getAttribute('aria-expanded') === 'true';
    settingsToggle.setAttribute('aria-expanded', String(!isOpen));
    settingsPanel.hidden = isOpen;
  });
  document.addEventListener('click', (event) => {
    if (!settingsMenu.contains(event.target)) closePanel();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !settingsPanel.hidden) {
      closePanel();
      settingsToggle.focus();
    }
  });

  const themeToggle = document.createElement('button');
  themeToggle.className = 'theme-toggle';
  themeToggle.type = 'button';
  themeToggle.addEventListener('click', () => {
    const toDark = root.dataset.theme !== 'dark';
    if (toDark) root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    safeStorage.set('cn-theme', toDark ? 'dark' : 'light');
    updateControls();
  });

  const languageToggle = document.createElement('button');
  languageToggle.className = 'language-toggle';
  languageToggle.type = 'button';
  languageToggle.addEventListener('click', () => {
    currentLanguage = currentLanguage === 'en' ? 'es' : 'en';
    safeStorage.set('cn-language', currentLanguage);
    applyLanguage();
  });

  settingsPanel.append(themeToggle, languageToggle);
  settingsMenu.append(settingsToggle, settingsPanel);
  navShell.append(settingsMenu);
});

/* Background / showcase videos: play only while visible, never for reduced motion or Save-Data */
const motionVideos = [...document.querySelectorAll('video[data-motion]')].map((video) => {
  return {
    video,
    paused: reducedMotion.matches || Boolean(navigator.connection?.saveData),
    visible: false,
  };
});

function syncVideo(item) {
  if (item.visible && !item.paused) {
    item.video.play()?.catch((error) => {
      if (error.name === 'NotAllowedError') { item.paused = true; syncVideo(item); }
    });
  } else {
    item.video.pause();
  }
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const item = motionVideos.find((candidate) => candidate.video === entry.target);
      if (item) { item.visible = entry.isIntersecting; syncVideo(item); }
    });
  }, { threshold: 0.2 });
  motionVideos.forEach((item) => observer.observe(item.video));
} else {
  motionVideos.forEach((item) => { item.visible = true; syncVideo(item); });
}

/* Translation: remember the original Spanish text, swap it from the lazily loaded dictionary */
const SKIP = '.settings-menu, script, style, svg, noscript';
const originalTextNodes = [];
const textWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (textWalker.nextNode()) {
  const node = textWalker.currentNode;
  if (node.nodeValue.trim() && !node.parentElement?.closest(SKIP)) originalTextNodes.push({ node, text: node.nodeValue });
}
const originalAttributes = [];
document.querySelectorAll('body [aria-label], body [placeholder], body [alt]').forEach((element) => {
  if (element.closest(SKIP)) return;
  ['aria-label', 'placeholder', 'alt'].forEach((attribute) => {
    if (element.hasAttribute(attribute)) originalAttributes.push({ element, attribute, value: element.getAttribute(attribute) });
  });
});
const originalTitle = document.title;
const originalMetaContent = [...document.querySelectorAll('meta[content]')].map((meta) => ({ meta, content: meta.getAttribute('content') }));

let englishRequested = false;
function loadEnglish() {
  if (englishRequested) return;
  englishRequested = true;
  const script = document.createElement('script');
  script.src = 'i18n-en.js';
  script.onload = () => { englishCopy = window.CN_EN || {}; applyLanguage(); };
  script.onerror = () => { englishRequested = false; currentLanguage = 'es'; applyLanguage(); };
  document.head.append(script);
}

function applyLanguage() {
  const isEnglish = currentLanguage === 'en';
  if (isEnglish && !englishCopy) { updateControls(); loadEnglish(); return; }
  const lookup = (value) => (isEnglish && englishCopy[value]) || null;

  root.lang = isEnglish ? 'en' : 'es-CR';
  originalTextNodes.forEach(({ node, text }) => {
    const translation = lookup(text.trim());
    node.nodeValue = translation ? text.replace(text.trim(), () => translation) : text;
  });
  originalAttributes.forEach(({ element, attribute, value }) => element.setAttribute(attribute, lookup(value) || value));
  document.title = lookup(originalTitle) || originalTitle;
  originalMetaContent.forEach(({ meta, content }) => meta.setAttribute('content', lookup(content) || content));
  document.querySelector('meta[property="og:locale"]')?.setAttribute('content', isEnglish ? 'en_US' : 'es_CR');
  updateControls();
}

function updateControls() {
  const isDark = root.dataset.theme === 'dark';
  document.querySelectorAll('.language-toggle').forEach((button) => {
    button.textContent = t('EN', 'ES');
    button.setAttribute('aria-label', t('Switch language to English', 'Cambiar el idioma a español'));
    button.setAttribute('title', t('Switch to English', 'Cambiar a español'));
  });
  document.querySelectorAll('.settings-toggle').forEach((button) => {
    button.setAttribute('aria-label', t('Abrir ajustes', 'Open settings'));
    button.setAttribute('title', t('Ajustes', 'Settings'));
  });
  document.querySelectorAll('.theme-toggle').forEach((button) => {
    const label = isDark ? t('Modo claro', 'Light mode') : t('Modo oscuro', 'Dark mode');
    button.innerHTML = `${isDark ? '☀' : '☾'} <span>${label}</span>`;
    button.setAttribute('aria-pressed', String(isDark));
    button.setAttribute('aria-label', isDark ? t('Activar modo claro', 'Turn on light mode') : t('Activar modo oscuro', 'Turn on dark mode'));
  });
}

applyLanguage();

/* Brand carousel: pause while touched, resume from the same position */
const brandCarousel = document.querySelector('.brand-carousel');
const brandTrack = document.querySelector('.brand-track');
if (brandCarousel && brandTrack) {
  let touchPausedAnimation = false;
  const pauseForTouch = () => {
    touchPausedAnimation = !reducedMotion.matches;
    if (touchPausedAnimation) brandTrack.style.animationPlayState = 'paused';
  };
  const resumeAfterTouch = () => {
    if (touchPausedAnimation) {
      const loopWidth = brandTrack.scrollWidth / 2;
      const transform = window.getComputedStyle(brandTrack).transform;
      const matrix = transform.match(/^matrix(3d)?\((.+)\)$/);
      const translateX = matrix ? Number(matrix[2].split(',')[matrix[1] ? 12 : 4]) : 0;
      if (loopWidth > 0) {
        const offset = -(((-translateX + brandCarousel.scrollLeft) % loopWidth + loopWidth) % loopWidth);
        brandTrack.style.animationDelay = `${offset / loopWidth * 32}s`;
        brandCarousel.scrollLeft = 0;
      }
      brandTrack.style.animationPlayState = '';
    }
    touchPausedAnimation = false;
  };
  brandCarousel.addEventListener('touchstart', pauseForTouch, { passive: true });
  brandCarousel.addEventListener('touchend', resumeAfterTouch, { passive: true });
  brandCarousel.addEventListener('touchcancel', resumeAfterTouch, { passive: true });
}

/* Contact form: builds the WhatsApp message in the browser; nothing is stored or sent to a server */
const SERVICES = {
  hardware: ['Reparación y mantenimiento de hardware', 'Hardware repair and maintenance'],
  datos: ['Recuperación de datos', 'Data recovery'],
  sistemas: ['Optimización y actualización de sistemas', 'System optimization and upgrades'],
};
const serviceKey = new URLSearchParams(window.location.search).get('servicio');
const service = Object.prototype.hasOwnProperty.call(SERVICES, serviceKey) ? SERVICES[serviceKey] : null;

const contactForm = document.querySelector('#contact-form');
const fallbackLink = document.querySelector('#whatsapp-fallback');
contactForm?.querySelector('button[type="submit"]')?.removeAttribute('disabled');
contactForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;

  const formData = new FormData(contactForm);
  const message = [
    t('Hola, Nanotrónica. Quiero coordinar la revisión de mi equipo.', 'Hello, Nanotrónica. I would like to schedule an equipment inspection.'),
    service && `${t('Servicio de interés', 'Service of interest')}: ${t(...service)}`,
    `${t('Nombre', 'Name')}: ${formData.get('name')}`,
    `${t('Marca y modelo', 'Make and model')}: ${formData.get('model') || t('No indicado', 'Not provided')}`,
    `${t('Problema', 'Issue')}: ${formData.get('message')}`,
    t(`He leído y acepto la Política de privacidad (versión del ${PRIVACY_POLICY_VERSION}).`,
      `I have read and accept the Privacy Policy (version dated ${PRIVACY_POLICY_VERSION}).`),
  ].filter(Boolean).join('\n');
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  if (fallbackLink) fallbackLink.href = whatsappUrl;
  const openedWindow = window.open(whatsappUrl, '_blank');
  if (openedWindow) openedWindow.opener = null;

  const status = contactForm.querySelector('.form-status');
  if (status) status.textContent = openedWindow
    ? t('Tu consulta está lista en WhatsApp. Envíala para completar el contacto.', 'Your inquiry is ready in WhatsApp. Send it to complete your request.')
    : t('No pudimos abrir WhatsApp automáticamente. Usa el enlace de respaldo para continuar.', 'We could not open WhatsApp automatically. Use the backup link to continue.');
});
