// Pruebas del revisor de contraste y de los colores reales de tokens.css.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { REQUIRED_TOKENS, checkTokens, contrastRatio, parseThemes } from '../../tools/check-contrast.js';

const tokensCss = readFileSync(fileURLToPath(new URL('../../src/ui/tokens.css', import.meta.url)), 'utf8');

test('negro sobre blanco da 21 a 1 y un color consigo mismo da 1 a 1', () => {
  assert.equal(contrastRatio('#000000', '#ffffff').toFixed(2), '21.00');
  assert.equal(contrastRatio('#336699', '#336699').toFixed(2), '1.00');
});

test('el gris #777777 sobre blanco queda justo debajo de 4.5 (caso conocido: 4.48)', () => {
  const ratio = contrastRatio('#777777', '#ffffff');
  assert.ok(ratio > 4.4 && ratio < 4.5, `se esperaba cerca de 4.48 y fue ${ratio}`);
});

test('lee los temas de un CSS, con comillas simples o dobles', () => {
  const css = ":root, [data-theme='dark'] { --bg: #000000; --x: 1px; } [data-theme=\"light\"] { --bg: #FFFFFF; }";
  assert.deepEqual(parseThemes(css), { dark: { bg: '#000000' }, light: { bg: '#ffffff' } });
});

test('ignora los comentarios del CSS', () => {
  const css = "/* [data-theme='dark'] { --bg: #123456; } */ [data-theme='light'] { --bg: #ffffff; }";
  assert.deepEqual(Object.keys(parseThemes(css)), ['light']);
});

test('avisa de un tema que no existe', () => {
  const problems = checkTokens(':root { --a: #000000; }');
  assert.equal(problems.length, 3);
  assert.match(problems[0], /Falta el tema/);
});

test('avisa de colores que faltan en un tema', () => {
  const problems = checkTokens("[data-theme='dark'] { --bg: #000000; }");
  assert.ok(problems.some((p) => /^dark: falta el color --text\./.test(p)));
});

test('detecta un contraste insuficiente y dice cuál par falla', () => {
  const weak = tokensCss.replace(/(\[data-theme='light'\][^}]*--text-muted:\s*)#[0-9a-f]{6}/i, '$1#b0b8c4');
  const problems = checkTokens(weak);
  assert.ok(problems.some((p) => /^light: texto secundario \(--text-muted sobre --bg\)/.test(p)), problems.join('\n'));
});

test('los colores reales de tokens.css cumplen en los tres temas', () => {
  assert.deepEqual(checkTokens(tokensCss), []);
});

test('los tres temas definen exactamente los mismos colores', () => {
  const themes = parseThemes(tokensCss);
  const dark = Object.keys(themes.dark).sort();
  assert.deepEqual(Object.keys(themes.light).sort(), dark);
  assert.deepEqual(Object.keys(themes.projection).sort(), dark);
  REQUIRED_TOKENS.forEach((token) => assert.ok(dark.includes(token), `falta --${token}`));
});
