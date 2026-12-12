// Pruebas de la lógica pura de src/ui: temas y teclado de las pestañas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, applyTheme, isTheme, nextTabIndex, themeFromSearch, themeFromSystem } from '../../src/ui/index.js';

function fakeRoot() {
  const attributes = {};
  return { attributes, setAttribute: (name, value) => (attributes[name] = value) };
}

test('hay tres temas: oscuro, claro y proyección', () => {
  assert.deepEqual(THEMES, ['dark', 'light', 'projection']);
  assert.equal(isTheme('light'), true);
  assert.equal(isTheme('rosado'), false);
});

test('applyTheme pone data-theme en la raíz', () => {
  const root = fakeRoot();
  assert.equal(applyTheme('projection', root), 'projection');
  assert.equal(root.attributes['data-theme'], 'projection');
});

test('applyTheme rechaza un tema desconocido con un mensaje claro', () => {
  assert.throws(() => applyTheme('rosado', fakeRoot()), /Tema desconocido: «rosado»/);
});

test('themeFromSearch lee ?tema= y descarta valores inválidos', () => {
  assert.equal(themeFromSearch('?tema=light'), 'light');
  assert.equal(themeFromSearch('?tema=nada'), null);
  assert.equal(themeFromSearch(''), null);
});

test('themeFromSystem elige claro solo si el sistema lo pide', () => {
  assert.equal(themeFromSystem(() => ({ matches: true })), 'light');
  assert.equal(themeFromSystem(() => ({ matches: false })), 'dark');
});

test('las flechas de las pestañas dan la vuelta, Inicio y Fin saltan a los extremos', () => {
  assert.equal(nextTabIndex('ArrowRight', 2, 3), 0);
  assert.equal(nextTabIndex('ArrowLeft', 0, 3), 2);
  assert.equal(nextTabIndex('Home', 2, 3), 0);
  assert.equal(nextTabIndex('End', 0, 3), 2);
  assert.equal(nextTabIndex('a', 0, 3), null);
});
