// API pública del sistema de diseño (capa «ui»). Las demás carpetas importan SOLO de aquí.
export { THEMES, DEFAULT_THEME, THEME_LABELS, isTheme, applyTheme, themeFromSearch, themeFromSystem } from './theme.js';
export { initTabs, nextTabIndex } from './components/tabs.js';
export { openModal, closeModal, initModals } from './components/modal.js';
