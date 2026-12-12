import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createA11y } from '../../../src/core/a11y.js';
import { FakeDocument, createFakeWindow } from './helpers.js';

function setup(options) {
  const doc = new FakeDocument();
  const win = createFakeWindow(options);
  return { doc, win, a11y: createA11y({ doc, win }) };
}

const regions = (doc) => doc.body.children;

test('announce crea una región aria-live educada y anuncia después de un instante', () => {
  const { doc, win, a11y } = setup();
  assert.equal(a11y.announce('Ejercicio resuelto'), true);
  const [region] = regions(doc);
  assert.equal(region.getAttribute('role'), 'status');
  assert.equal(region.getAttribute('aria-live'), 'polite');
  assert.equal(region.getAttribute('aria-atomic'), 'true');
  assert.equal(region.textContent, ''); // vaciada primero
  win.advance(100);
  assert.equal(region.textContent, 'Ejercicio resuelto');
});

test('el mismo mensaje se anuncia de nuevo y el texto viejo se limpia', () => {
  const { doc, win, a11y } = setup();
  a11y.announce('Hola');
  win.advance(100);
  a11y.announce('Hola');
  const [region] = regions(doc);
  assert.equal(region.textContent, ''); // se vació para que el lector lo lea otra vez
  win.advance(100);
  assert.equal(region.textContent, 'Hola');
  win.advance(10000);
  assert.equal(region.textContent, '');
});

test('assertive usa role alert y una región aparte; las regiones se reutilizan', () => {
  const { doc, a11y } = setup();
  a11y.announce('uno');
  a11y.announce('dos');
  a11y.announce('error', { assertive: true });
  assert.equal(regions(doc).length, 2);
  assert.equal(regions(doc)[1].getAttribute('role'), 'alert');
});

test('las regiones quedan ocultas con CSSOM, sin hoja de estilos', () => {
  const { doc, a11y } = setup();
  a11y.announce('x');
  const { style } = regions(doc)[0];
  assert.equal(style.position, 'absolute');
  assert.equal(style.width, '1px');
});

test('si alguien saca la región del documento, se vuelve a crear', () => {
  const { doc, a11y } = setup();
  a11y.announce('uno');
  regions(doc)[0].isConnected = false;
  a11y.announce('dos');
  assert.equal(regions(doc).length, 2);
});

test('mensajes vacíos o sin documento no hacen nada ni fallan', () => {
  const { a11y } = setup();
  assert.equal(a11y.announce(''), false);
  assert.equal(a11y.announce('   '), false);
  assert.equal(a11y.announce(42), false);
  const sinDocumento = createA11y({ doc: undefined, win: createFakeWindow() });
  assert.equal(sinDocumento.announce('hola'), false);
  assert.equal(sinDocumento.moveFocus('#x'), false);
  assert.equal(typeof sinDocumento.saveFocus(), 'function');
});

test('moveFocus enfoca un elemento no enfocable con tabindex temporal', () => {
  const { doc, a11y } = setup();
  const title = doc.createElement('h1');
  title.setAttribute('id', 'titulo');
  const other = doc.createElement('button');
  assert.equal(a11y.moveFocus('#titulo'), true);
  assert.equal(doc.activeElement, title);
  assert.equal(title.getAttribute('tabindex'), '-1');
  other.focus(); // al salir, se quita el tabindex temporal
  assert.equal(title.hasAttribute('tabindex'), false);
});

test('moveFocus respeta un tabindex que ya existía y pasa preventScroll', () => {
  const { doc, a11y } = setup();
  const el = doc.createElement('div');
  el.setAttribute('tabindex', '0');
  a11y.moveFocus(el, { preventScroll: true });
  assert.equal(el.getAttribute('tabindex'), '0');
  assert.deepEqual(el.focusCalls, [{ preventScroll: true }]);
});

test('moveFocus devuelve false si no encuentra el elemento', () => {
  const { a11y } = setup();
  assert.equal(a11y.moveFocus('#no-existe'), false);
  assert.equal(a11y.moveFocus(null), false);
  assert.equal(a11y.moveFocus({}), false);
});

test('saveFocus devuelve el foco a quien lo tenía', () => {
  const { doc, a11y } = setup();
  const opener = doc.body.appendChild(doc.createElement('button'));
  const modal = doc.body.appendChild(doc.createElement('div'));
  opener.focus();
  const restore = a11y.saveFocus();
  modal.focus();
  assert.equal(restore(), true);
  assert.equal(doc.activeElement, opener);
});

test('saveFocus no hace nada si el elemento ya no está en la página o era el body', () => {
  const { doc, a11y } = setup();
  assert.equal(a11y.saveFocus()(), false); // el foco estaba en el body
  const opener = doc.body.appendChild(doc.createElement('button'));
  opener.focus();
  const restore = a11y.saveFocus();
  opener.isConnected = false; // alguien lo sacó de la página
  assert.equal(restore(), false);
});

test('movimiento: sigue al sistema, y el aprendiz puede forzarlo', () => {
  const { doc, a11y } = setup({ reducedMotion: true });
  assert.equal(a11y.prefersReducedMotion(), true);
  assert.equal(doc.documentElement.getAttribute('data-motion'), 'reduced');
  const seen = [];
  a11y.onMotionChange((reduced) => seen.push(reduced));
  a11y.setMotionPreference('full');
  assert.equal(a11y.prefersReducedMotion(), false);
  assert.equal(doc.documentElement.getAttribute('data-motion'), 'full');
  assert.equal(a11y.motionPreference(), 'full');
  a11y.setMotionPreference('reduce');
  a11y.setMotionPreference('reduce'); // sin cambio: no avisa de nuevo
  assert.deepEqual(seen, [false, true]);
});

test('movimiento: un cambio del sistema solo cuenta si el aprendiz no eligió', () => {
  const { win, doc, a11y } = setup({ reducedMotion: false });
  const seen = [];
  a11y.onMotionChange((reduced) => seen.push(reduced));
  win.setSystemReducedMotion(true);
  assert.deepEqual(seen, [true]);
  assert.equal(doc.documentElement.getAttribute('data-motion'), 'reduced');
  a11y.setMotionPreference('full');
  win.setSystemReducedMotion(false);
  win.setSystemReducedMotion(true);
  assert.deepEqual(seen, [true, false]); // el sistema ya no manda
});

test('movimiento: valores inválidos lanzan; sin matchMedia se asume movimiento normal', () => {
  const { a11y } = setup();
  assert.throws(() => a11y.setMotionPreference('mucho'), /inválida/);
  const doc = new FakeDocument();
  const old = createA11y({ doc, win: {} });
  assert.equal(old.prefersReducedMotion(), false);
  assert.equal(doc.documentElement.getAttribute('data-motion'), 'full');
});

test('los métodos funcionan sueltos', () => {
  const { a11y } = setup();
  const { announce, prefersReducedMotion } = a11y;
  assert.equal(announce('hola'), true);
  assert.equal(prefersReducedMotion(), false);
});
