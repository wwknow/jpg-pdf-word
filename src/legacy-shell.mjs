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

// Native links keep the actual tool URL, history and reload behavior.
// Old-site-style basic keyboard interactions.
document.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();

  if ((event.ctrlKey || event.metaKey) && key === 'k') {
    const search = $('search');
    if (search) {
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
    }
  }
});
