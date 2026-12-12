// Interacción de styleguide.html: selector de tema, pestañas y ventana modal.
import { THEMES, THEME_LABELS, applyTheme, initModals, initTabs, themeFromSearch, themeFromSystem } from './index.js';

function markPressed(current) {
  document.querySelectorAll('[data-theme-choice]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === current));
  });
}

function chooseTheme(name) {
  applyTheme(name);
  markPressed(name);
  const label = document.getElementById('theme-status');
  if (label) label.textContent = `Tema actual: ${THEME_LABELS[name]}`;
}

function initThemeButtons() {
  document.querySelectorAll('[data-theme-choice]').forEach((button) => {
    if (THEMES.includes(button.dataset.themeChoice)) {
      button.addEventListener('click', () => chooseTheme(button.dataset.themeChoice));
    }
  });
  chooseTheme(themeFromSearch(location.search) ?? themeFromSystem(window.matchMedia.bind(window)));
}

initThemeButtons();
initTabs();
initModals();
