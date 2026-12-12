import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStore } from '../../../src/core/store.js';

const newStore = (initial = {}, options = { strict: true }) => createStore(initial, options);
const ID = 'pseint.l02.variables'; // los ids llevan puntos: por eso las rutas son arreglos

test('set y get por ruta, con ids que llevan puntos', () => {
  const store = newStore();
  store.set(['lessons', ID], { done: true, screen: 14 });
  assert.equal(store.get(['lessons', ID, 'done']), true);
  assert.deepEqual(store.get(['lessons', ID]), { done: true, screen: 14 });
  assert.equal(store.get(['lessons', 'otra']), undefined);
});

test('get sin argumentos devuelve todo el estado; una clave suelta es un texto', () => {
  const store = newStore({ profile: { name: 'Ana' } });
  assert.deepEqual(store.get(), { profile: { name: 'Ana' } });
  assert.deepEqual(store.get('profile'), { name: 'Ana' });
  assert.throws(() => store.get(undefined), TypeError); // un undefined por error no devuelve todo
  assert.throws(() => store.get([]), TypeError);
});

test('el estado está congelado: nadie lo modifica por fuera', () => {
  const store = newStore({ profile: { name: 'Ana', tags: ['a'] } });
  assert.throws(() => { store.get('profile').name = 'Luis'; }, TypeError);
  assert.throws(() => { store.get(['profile', 'tags']).push('b'); }, TypeError);
  const mine = { x: 1 };
  store.set('mine', mine);
  assert.throws(() => { mine.x = 2; }, TypeError); // lo que entrega quien llama también queda congelado
});

test('solo admite JSON', () => {
  const store = newStore();
  class Gato {}
  const invalidos = [() => {}, new Date(), new Map(), new Gato(), NaN, Infinity, undefined, Symbol('x'), 10n];
  for (const value of invalidos) {
    assert.throws(() => store.set('x', value), TypeError, String(value));
  }
  assert.throws(() => store.set('x', { dentro: () => {} }), /x\.dentro/);
  assert.throws(() => store.update({ x: { lista: [1, undefined] } }), /x\.lista\[1\]/);
  const ciclico = {};
  ciclico.yo = ciclico;
  assert.throws(() => store.set('c', ciclico), /demasiado profundo/);
});

test('rechaza claves peligrosas (contaminación de prototipos)', () => {
  const store = newStore();
  assert.throws(() => store.set('__proto__', { x: 1 }), TypeError);
  assert.throws(() => store.set(['a', 'constructor'], 1), TypeError);
  assert.throws(() => store.set('a', JSON.parse('{"__proto__": {"x": 1}}')), /prohibida/);
  assert.equal({}.x, undefined);
});

test('no se puede escribir dentro de algo que no es un objeto', () => {
  const store = newStore({ n: 5 });
  assert.throws(() => store.set(['n', 'x'], 1), /no es un objeto/);
});

test('lo que no cambia conserva su identidad (estructura compartida)', () => {
  const store = newStore();
  store.set(['lessons', 'a'], { done: true });
  const before = store.get(['lessons', 'a']);
  store.set(['lessons', 'b'], { done: false });
  assert.equal(store.get(['lessons', 'a']), before);
});

test('escribir el mismo valor no cambia nada: ni el estado ni avisos', () => {
  const store = newStore({ n: 1, lessons: { a: { done: true } } });
  const before = store.get();
  let notifications = 0;
  store.watch((s) => s, () => { notifications += 1; });
  assert.equal(store.set('n', 1), false);
  assert.equal(store.set(['lessons', 'a', 'done'], true), false);
  assert.equal(store.update({ n: 1 }), false);
  assert.equal(store.get(), before); // misma identidad: no se creó un estado nuevo
  assert.equal(notifications, 0);
  assert.equal(store.set('n', 2), true);
  assert.equal(notifications, 1);
});

test('remove quita la clave y no hace nada si no existe', () => {
  const store = newStore({ lessons: { a: { done: true }, b: { done: false } } });
  assert.equal(store.remove(['lessons', 'a']), true);
  assert.deepEqual(store.get('lessons'), { b: { done: false } });
  assert.equal(store.remove(['lessons', 'zzz']), false);
  assert.equal(store.remove(['nada', 'de', 'esto']), false);
});

test('update acepta un objeto o una función y notifica una sola vez', () => {
  const store = newStore({ levels: {}, lessons: {} });
  let notifications = 0;
  store.watch((s) => s, () => { notifications += 1; });
  store.update({ levels: { l1: 'done' }, lessons: { a: 1 } });
  store.update((s) => ({ lessons: { ...s.lessons, b: 2 } }));
  assert.equal(notifications, 2);
  assert.deepEqual(store.get('lessons'), { a: 1, b: 2 });
  assert.throws(() => store.update(null), TypeError);
  assert.throws(() => store.update(() => 'no es objeto'), TypeError);
});

test('replace cambia todo el estado', () => {
  const store = newStore({ a: 1 });
  store.replace({ b: 2 });
  assert.deepEqual(store.get(), { b: 2 });
  assert.throws(() => store.replace([]), TypeError);
});

test('select devuelve el valor derivado en este instante', () => {
  const store = newStore({ lessons: { a: { done: true }, b: { done: false } } });
  const done = store.select((s) => Object.values(s.lessons).filter((l) => l.done).length);
  assert.equal(done, 1);
  assert.throws(() => store.select('no soy función'), TypeError);
});

test('watch avisa solo cuando el valor observado cambia', () => {
  const store = newStore({ n: 1, otro: 1 });
  const seen = [];
  store.watch((s) => s.n, (value, previous) => seen.push([value, previous]));
  store.set('otro', 2); // no afecta a n
  store.set('n', 1); // mismo valor
  store.set('n', 2);
  assert.deepEqual(seen, [[2, 1]]);
});

test('watch con valores derivados y comparador propio', () => {
  const store = newStore({ lessons: {} });
  const counts = [];
  store.watch((s) => Object.keys(s.lessons).length, (n) => counts.push(n));
  store.set(['lessons', 'a'], { done: false });
  store.set(['lessons', 'a'], { done: true }); // sigue habiendo 1 lección
  store.set(['lessons', 'b'], { done: false });
  assert.deepEqual(counts, [1, 2]);

  const deep = [];
  const equalJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  store.watch((s) => ({ ...s.lessons.a }), (v) => deep.push(v), { equals: equalJson });
  store.set(['lessons', 'a'], { done: true }); // igual en contenido
  store.set(['lessons', 'a'], { done: false });
  assert.deepEqual(deep, [{ done: false }]);
});

test('watch: immediate, cancelar y conteo', () => {
  const store = newStore({ n: 1 });
  const seen = [];
  const cancel = store.watch((s) => s.n, (v) => seen.push(v), { immediate: true });
  assert.deepEqual(seen, [1]);
  assert.equal(store.watcherCount(), 1);
  cancel();
  store.set('n', 2);
  assert.deepEqual(seen, [1]);
  assert.equal(store.watcherCount(), 0);
});

test('un observador que falla no impide avisar a los demás (producción)', () => {
  const errors = [];
  const store = newStore({ n: 0 }, { strict: false, onError: (e) => errors.push(e) });
  let reached = false;
  store.watch((s) => s.n, () => { throw new Error('roto'); });
  store.watch((s) => s.n, () => { reached = true; });
  store.set('n', 1);
  assert.equal(reached, true);
  assert.equal(errors.length, 1);
});

test('en desarrollo el error del observador se relanza', () => {
  const store = newStore({ n: 0 });
  store.watch((s) => s.n, () => { throw new Error('roto'); });
  assert.throws(() => store.set('n', 1), /roto/);
  assert.equal(store.get('n'), 1); // el cambio sí quedó hecho
});

test('un observador que reescribe lo que observa se corta con un error claro', () => {
  const store = newStore({ n: 0 });
  store.watch((s) => s.n, (value) => store.set('n', value + 1));
  assert.throws(() => store.set('n', 1), /Ciclo en store\.update/);
});

test('los métodos funcionan sueltos', () => {
  const { get, set } = newStore();
  set('a', 1);
  assert.equal(get('a'), 1);
});

test('el estado inicial debe ser un objeto simple y válido', () => {
  assert.throws(() => createStore([]), TypeError);
  assert.throws(() => createStore({ f: () => {} }), TypeError);
});
