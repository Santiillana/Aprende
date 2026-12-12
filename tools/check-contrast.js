// Revisa el contraste de los colores de src/ui/tokens.css en cada tema (WCAG 2.2 AA).
//   Texto: 4.5 a 1. Elementos de interfaz (bordes de campos, iconos, foco): 3 a 1.
//   El tema «projection» (televisor) exige más: texto 7 a 1 y elementos 4.5 a 1.
// Uso: npm run check:contrast
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CONCEPTS = ['variable', 'input', 'output', 'operation', 'condition', 'loop', 'list', 'function'];
const MINIMUMS = {
  dark: { text: 4.5, ui: 3 },
  light: { text: 4.5, ui: 3 },
  projection: { text: 7, ui: 4.5 },
};

// Cada regla: [color de primer plano, color de fondo, clase de mínimo, para qué sirve].
function buildRules() {
  const rules = [];
  for (const bg of ['bg', 'surface', 'surface-2']) {
    rules.push(['text', bg, 'text', 'texto principal']);
    rules.push(['text-muted', bg, 'text', 'texto secundario']);
  }
  rules.push(['on-accent', 'accent', 'text', 'texto del botón principal']);
  rules.push(['on-accent', 'accent-hover', 'text', 'texto del botón principal (encima)']);
  rules.push(['accent', 'bg', 'ui', 'borde del botón principal']);
  for (const bg of ['bg', 'surface']) {
    rules.push(['focus', bg, 'ui', 'anillo de foco']);
    rules.push(['line-strong', bg, 'ui', 'borde de campos y controles']);
  }
  for (const name of ['ok', 'warn', 'note']) {
    rules.push([name, 'surface', 'ui', `icono del aviso «${name}»`]);
    rules.push(['text', `${name}-soft`, 'text', `texto sobre el aviso «${name}»`]);
  }
  for (const name of CONCEPTS) {
    const c = `c-${name}`;
    rules.push([c, 'surface', 'ui', `color del concepto «${name}»`]);
    rules.push([c, 'bg', 'ui', `color del concepto «${name}» sobre el fondo`]);
    rules.push([c, `${c}-soft`, 'ui', `icono del concepto «${name}» en su chip`]);
    rules.push(['text', `${c}-soft`, 'text', `texto del chip «${name}»`]);
  }
  return rules;
}

export const REQUIRED_TOKENS = [...new Set(buildRules().flatMap((rule) => [rule[0], rule[1]]))];

function channel(value) {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Lee tokens.css y devuelve { dark: { bg: '#0b1b33', ... }, light: {...}, projection: {...} }.
export function parseThemes(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const themes = {};
  for (const [, selector, body] of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const [, name] of selector.matchAll(/\[data-theme=["']([a-z]+)["']\]/g)) {
      themes[name] ??= {};
      for (const [, key, value] of body.matchAll(/--([\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
        themes[name][key] = value.toLowerCase();
      }
    }
  }
  return themes;
}

export function checkTokens(css) {
  const themes = parseThemes(css);
  const problems = [];
  for (const name of Object.keys(MINIMUMS)) {
    const tokens = themes[name];
    if (!tokens) {
      problems.push(`Falta el tema «${name}» en tokens.css.`);
      continue;
    }
    const missing = REQUIRED_TOKENS.filter((token) => !tokens[token]);
    missing.forEach((token) => problems.push(`${name}: falta el color --${token}.`));
    if (missing.length > 0) continue;
    for (const [fg, bg, kind, what] of buildRules()) {
      const ratio = contrastRatio(tokens[fg], tokens[bg]);
      const needed = MINIMUMS[name][kind];
      if (ratio < needed) {
        problems.push(`${name}: ${what} (--${fg} sobre --${bg}) tiene ${ratio.toFixed(2)}:1 y necesita ${needed}:1.`);
      }
    }
  }
  return problems;
}

function main() {
  const file = fileURLToPath(new URL('../src/ui/tokens.css', import.meta.url));
  const problems = checkTokens(readFileSync(file, 'utf8'));
  if (problems.length === 0) {
    console.log(`check:contrast: ${buildRules().length} pares revisados en 3 temas, todos cumplen.`);
    return;
  }
  problems.forEach((problem) => console.error(problem));
  console.error(`\ncheck:contrast: ${problems.length} problema(s) de contraste.`);
  process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
