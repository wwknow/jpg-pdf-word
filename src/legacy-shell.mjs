import {shellText} from './shell-i18n.mjs';
import './shell-shortcuts.mjs';
import './shell-preview.mjs';
const $ = id => document.getElementById(id);
const safeGet = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const safeSet = (key, value) => {
  try { localStorage.setItem(key, value); } catch {}
};

if (new URLSearchParams(location.search).has('embedded')) {
  document.documentElement.classList.add('tool-embedded');
}

const labels = {
  en: ['Settings', 'Full width mode', 'Compact mode'],
  zh: ['设置', '全宽模式', '紧凑模式'],
  'zh-TW': ['設定', '全寬模式', '精簡模式']
};

const lang = document.documentElement.lang;
const strings = [0,1,2].map(i => shellText(lang,i));
const settingsTitle = $('settings-title');

if (settingsTitle) settingsTitle.textContent = strings[0];

const wideLabel = document.querySelector('[data-shell-label="wide"]');
const compactLabel = document.querySelector('[data-shell-label="compact"]');
if (wideLabel) wideLabel.textContent = strings[1];
if (compactLabel) compactLabel.textContent = strings[2];

// Sticky navigation and mobile dropdown.
const menu = $('mobile-menu');
const toggle = $('mobile-menu-button');

function closeMenu() {
  if (!menu || !toggle) return;
  menu.hidden = true;
  toggle.setAttribute('aria-expanded', 'false');
}

if (toggle && menu) {
  toggle.addEventListener('click', () => {
    const opening = menu.hidden;
    menu.hidden = !opening;
    toggle.setAttribute('aria-expanded', String(opening));
  });

  menu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('click', event => {
    if (!menu.hidden &&
        !menu.contains(event.target) &&
        !toggle.contains(event.target)) {
      closeMenu();
    }
  });
}

// Display preferences, without altering theme or visual tokens.
const wide = $('full-width-toggle');
const compact = $('compact-mode-toggle');
const prefKey = 'wwknow-layout-preferences-v1';

let preferences = {wide: false, compact: false};
try {
  const stored = JSON.parse(safeGet(prefKey) || '{}');
  preferences.wide = stored.wide === true;
  preferences.compact = stored.compact === true;
} catch {}

function applyPreferences() {
  document.body.classList.toggle('full-width-mode', preferences.wide);
  document.body.classList.toggle('compact-mode', preferences.compact);
  if (wide) wide.checked = preferences.wide;
  if (compact) compact.checked = preferences.compact;
}

applyPreferences();

if (wide) wide.addEventListener('change', () => {
  preferences.wide = wide.checked;
  applyPreferences();
  safeSet(prefKey, JSON.stringify(preferences));
});

if (compact) compact.addEventListener('change', () => {
  preferences.compact = compact.checked;
  applyPreferences();
  safeSet(prefKey, JSON.stringify(preferences));
});

// Settings modal.
const dialog = $('shortcuts-modal');
const openSettings = $('open-shortcuts-btn');
const closeSettingsButton = $('close-shortcuts-modal');

function closeSettings() {
  if (!dialog || dialog.hidden) return;
  dialog.hidden = true;
  openSettings?.focus();
}

if (openSettings && dialog) {
  openSettings.addEventListener('click', () => {
    closeMenu();
    dialog.hidden = false;
    closeSettingsButton?.focus();
  });

  closeSettingsButton?.addEventListener('click', closeSettings);

  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeSettings();
  });
}

// Legacy in-page tool interaction. The independent tool pages remain
// operational for SEO, direct links, and all existing PDF engines.
const gridView = $('grid-view');
const toolPanel = $('tool-interface');
const frame = $('tool-frame');
const back = $('back-to-grid');
const title = $('active-tool-title');
const hero = $('hero-section') ||
  document.querySelector('main > .hero');
const features = $('features-section');

function openTool(card) {
  if (!gridView || !toolPanel || !frame || !card) return;

  const target = new URL(card.href, location.href);
  if (target.origin !== location.origin) return;

  target.searchParams.set('embedded', '1');
  gridView.hidden = true;
  if (hero) hero.hidden = true;
  if (features) features.hidden = true;

  toolPanel.hidden = false;
  document.body.classList.add('tool-is-open');

  const name = card.querySelector('h2')?.textContent ||
    card.textContent.trim();
  title.textContent = name;
  frame.title = name;
  frame.src = target.href;

  toolPanel.scrollIntoView({block: 'start', behavior: 'instant'});
  title.focus({preventScroll: true});
}

function closeTool() {
  if (!toolPanel || toolPanel.hidden) return;

  toolPanel.hidden = true;
  gridView.hidden = false;
  if (hero) hero.hidden = false;
  if (features) features.hidden = false;

  document.body.classList.remove('tool-is-open');
  if (frame) frame.removeAttribute('src');

  gridView.scrollIntoView({block: 'start', behavior: 'instant'});
}

document.querySelectorAll('#tool-grid a.card').forEach(card => {
  card.addEventListener('click', event => {
    if (event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;

    event.preventDefault();
    openTool(card);
  });
});

back?.addEventListener('click', closeTool);
document.querySelectorAll(
  '#desktop-nav a, #mobile-menu a, .hero-cta'
).forEach(a=>{
  if(a.hash==='#tools-header' && a.pathname===location.pathname){
    a.addEventListener('click',()=>{
      closeTool();
      closeMenu();
    });
  }
});


// Keep the iframe large enough for the actual tool form.
let resizeObserver;

frame?.addEventListener('load', () => {
  try {
    resizeObserver?.disconnect();
    const doc = frame.contentDocument;
    if (!doc || !doc.body) return;

    const resize = () => {
      const height = Math.max(
        540,
        doc.documentElement.scrollHeight,
        doc.body.scrollHeight
      );
      frame.style.height = Math.min(height + 16, 60000) + 'px';
    };

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(doc.body);
    resize();
  } catch {}
});

// Old-site-style basic keyboard interactions.
document.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();

  if ((event.ctrlKey || event.metaKey) && key === 'k') {
    const search = $('search');
    if (search && toolPanel?.hidden !== false) {
      event.preventDefault();
      search.focus();
      search.select();
    }
  }

  if (event.key === 'Escape') {
    if (dialog && !dialog.hidden) {
      closeSettings();
    } else if (menu && !menu.hidden) {
      closeMenu();
    } else {
      closeTool();
    }
  }
});
