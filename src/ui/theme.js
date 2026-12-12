// Temas visuales: oscuro (plano técnico), claro (papel de plano) y proyección (televisor).
// Este módulo solo cambia el atributo data-theme de <html>; los colores viven en tokens.css.
// Guardar la elección de la persona le corresponde al módulo de almacenamiento (M02).

export const THEMES = ['dark', 'light', 'projection'];
export const DEFAULT_THEME = 'dark';

export const THEME_LABELS = {
  dark: 'Oscuro',
  light: 'Claro',
  projection: 'Proyección',
};

export function isTheme(name) {
  return THEMES.includes(name);
}

// Aplica un tema a la página. Devuelve el nombre aplicado.
export function applyTheme(name, root = document.documentElement) {
  if (!isTheme(name)) throw new Error(`Tema desconocido: «${name}». Los temas son: ${THEMES.join(', ')}.`);
  root.setAttribute('data-theme', name);
  return name;
}

// Tema pedido en la dirección: «?tema=light». Si no hay o no es válido, devuelve null.
export function themeFromSearch(search) {
  const name = new URLSearchParams(search).get('tema');
  return isTheme(name) ? name : null;
}

// Tema según la preferencia del sistema operativo (claro u oscuro).
export function themeFromSystem(matchMedia) {
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : DEFAULT_THEME;
}
