import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRouter } from '../../../src/core/router.js';
import { createFakeWindow } from './helpers.js';

function setup(hash = '') {
  const win = createFakeWindow({ hash });
  const router = createRouter({ win, strict: true });
  router.define('map', '/mapa').define('lesson', '/leccion/:id').define('home', '/');
  return { win, router };
}

test('define valida los patrones', () => {
  const router = createRouter({ win: createFakeWindow(), strict: true });
  assert.throws(() => router.define('x', 'sin-barra'), /debe empezar por/);
  assert.throws(() => router.define('x', '/a//b'), /segmentos vacíos/);
  assert.throws(() => router.define('x', '/a/:'), /parámetro/);
  assert.throws(() => router.define('x', '/a/:id/:id'), /repetido/);
  assert.throws(() => router.define('', '/a'), /nombre/);
  router.define('ok', '/ok');
  assert.throws(() => router.define('ok', '/otra'), /ya está definida/);
});

test('resolve entiende hash, parámetros con puntos, query y barra final', () => {
  const { router } = setup();
  const route = router.resolve('#/leccion/pseint.l02.variables?pantalla=3&modo=tv');
  assert.equal(route.name, 'lesson');
  assert.deepEqual(route.params, { id: 'pseint.l02.variables' });
  assert.deepEqual(route.query, { pantalla: '3', modo: 'tv' });
  assert.equal(route.notFound, false);
  assert.equal(router.resolve('#/mapa/').name, 'map');
  assert.equal(router.resolve('').name, 'home');
  assert.equal(router.resolve('#/').name, 'home');
});

test('resolve decodifica los parámetros', () => {
  const { router } = setup();
  assert.equal(router.resolve('#/leccion/a%20b').params.id, 'a b');
});

test('lo desconocido o mal formado es notFound (nunca lanza)', () => {
  const { router } = setup();
  for (const hash of ['#/nada', '#/leccion', '#/leccion/a/b', '#/leccion/%E0%A4%A', '#//mapa']) {
    const route = router.resolve(hash);
    assert.equal(route.notFound, true, hash);
    assert.equal(route.name, null);
    assert.deepEqual(route.params, {});
  }
});

test('un parámetro no puede contaminar prototipos', () => {
  const { router } = setup();
  const route = router.resolve('#/leccion/x?__proto__=1');
  assert.equal({}.polluted, undefined);
  assert.equal(Object.hasOwn(route.query, '__proto__'), true);
});

test('href codifica los parámetros y exige los que faltan', () => {
  const { router } = setup();
  assert.equal(router.href('map'), '#/mapa');
  assert.equal(router.href('home'), '#/');
  assert.equal(router.href('lesson', { id: 'pseint.l02.variables' }), '#/leccion/pseint.l02.variables');
  assert.equal(router.href('lesson', { id: 'a/b ñ' }, { pantalla: 2 }), '#/leccion/a%2Fb%20%C3%B1?pantalla=2');
  assert.throws(() => router.href('lesson'), /«id»/);
  assert.throws(() => router.href('nada'), /No existe la ruta/);
  // lo que construye href, resolve lo entiende de vuelta
  assert.equal(router.resolve(router.href('lesson', { id: 'a/b ñ' })).params.id, 'a/b ñ');
});

test('start avisa la ruta inicial y cada cambio posterior', () => {
  const { win, router } = setup('#/mapa');
  const seen = [];
  router.onChange((route) => seen.push(route.name));
  assert.equal(router.start().name, 'map');
  router.go('/leccion/pseint.l02.variables');
  router.go('#/mapa');
  assert.deepEqual(seen, ['map', 'lesson', 'map']);
  assert.equal(win.location.hash, '#/mapa');
});

test('ir al mismo destino no repite el aviso', () => {
  const { router } = setup('#/mapa');
  let calls = 0;
  router.onChange(() => { calls += 1; });
  router.start();
  router.go('/mapa');
  router.go('/mapa/'); // misma ruta con barra final
  assert.equal(calls, 1);
});

test('un hashchange repetido o un replace al mismo destino no repiten el aviso', () => {
  const { win, router } = setup('#/mapa');
  let calls = 0;
  router.onChange(() => { calls += 1; });
  router.start();
  win.dispatch('hashchange');
  win.dispatch('hashchange');
  router.go('/mapa', { replace: true });
  assert.equal(calls, 1);
  router.go('/leccion/x');
  win.dispatch('hashchange');
  assert.equal(calls, 2);
});

test('replace no deja entrada nueva en el historial pero sí avisa', () => {
  const { win, router } = setup('#/mapa');
  const seen = [];
  router.onChange((route) => seen.push(route.name));
  router.start();
  router.go('/leccion/x', { replace: true });
  assert.deepEqual(win.historyCalls, ['#/leccion/x']);
  assert.deepEqual(seen, ['map', 'lesson']);
});

test('current lee la barra de direcciones aunque no se haya iniciado', () => {
  const { router } = setup('#/leccion/abc');
  assert.equal(router.current().params.id, 'abc');
});

test('go antes de start cambia el hash pero no avisa a nadie', () => {
  const { win, router } = setup();
  let calls = 0;
  router.onChange(() => { calls += 1; });
  router.go('/mapa');
  assert.equal(win.location.hash, '#/mapa');
  assert.equal(calls, 0);
});

test('stop deja de escuchar y start puede repetirse sin duplicar', () => {
  const { win, router } = setup('#/mapa');
  let calls = 0;
  router.onChange(() => { calls += 1; });
  router.start();
  router.start();
  assert.equal(win.listenerCount('hashchange'), 1);
  router.stop();
  assert.equal(win.listenerCount('hashchange'), 0);
  router.go('/leccion/x');
  assert.equal(calls, 1);
});

test('cancelar un oyente funciona; un oyente que falla no impide a los demás (producción)', () => {
  const win = createFakeWindow({ hash: '#/mapa' });
  const errors = [];
  const router = createRouter({ win, strict: false, onError: (e) => errors.push(e) });
  router.define('map', '/mapa').define('lesson', '/leccion/:id');
  let reached = 0;
  router.onChange(() => { throw new Error('roto'); });
  const cancel = router.onChange(() => { reached += 1; });
  router.start();
  cancel();
  router.go('/leccion/x');
  assert.equal(reached, 1);
  assert.equal(errors.length, 2);
  assert.throws(() => router.onChange('no'), TypeError);
});
