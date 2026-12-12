import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMemoryBackend, detectBackend } from '../../../src/core/storage-backend.js';
import { createStorage, storageKey } from '../../../src/core/storage.js';
import { createFlakyBackend, quotaError } from './helpers.js';

const KEY = storageKey({ profile: 'p1', competence: 'pseint', domain: 'progress' });
const V1 = { version: 1 };

test('storageKey arma la clave del diseño y valida cada parte', () => {
  assert.equal(KEY, 'aprende:v1:p1:pseint:progress');
  assert.throws(() => storageKey({ profile: 'Ana', competence: 'pseint', domain: 'progress' }), /profile/);
  assert.throws(() => storageKey({ profile: 'p:1', competence: 'pseint', domain: 'progress' }), /profile/);
  assert.throws(() => storageKey({ profile: 'p1', competence: '', domain: 'progress' }), /competence/);
  assert.throws(() => storageKey({ profile: 'p1', competence: 'pseint' }), /domain/);
});

test('lo que no existe se lee como vacío', () => {
  assert.deepEqual(createStorage({ backend: createMemoryBackend() }).load(KEY, V1), { status: 'empty', value: null });
});

test('guardar y leer devuelve el mismo documento', () => {
  const storage = createStorage({ backend: createMemoryBackend() });
  const doc = { v: 1, profile: { name: 'Ana' }, lessons: {} };
  assert.deepEqual(storage.save(KEY, doc), { ok: true, persisted: true });
  assert.deepEqual(storage.load(KEY, V1), { status: 'ok', value: doc });
});

test('save exige un documento con versión', () => {
  const storage = createStorage({ backend: createMemoryBackend() });
  assert.throws(() => storage.save(KEY, { sinVersion: true }), TypeError);
  assert.throws(() => storage.save(KEY, [1, 2]), TypeError);
  assert.throws(() => storage.save(KEY, { v: 0 }), TypeError);
});

test('el esquema es obligatorio y se valida', () => {
  const storage = createStorage({ backend: createMemoryBackend() });
  assert.throws(() => storage.load(KEY), TypeError);
  assert.throws(() => storage.load(KEY, { version: 0 }), TypeError);
});

test('JSON dañado: se aparta una copia y no se pierde nada', () => {
  const backend = createMemoryBackend();
  backend.setItem(KEY, '{esto no es json');
  const storage = createStorage({ backend });
  const result = storage.load(KEY, V1);
  assert.equal(result.status, 'corrupt');
  assert.equal(result.reason, 'json-invalido');
  assert.equal(storage.raw(result.backupKey), '{esto no es json');
  storage.save(KEY, { v: 1 }); // guardar de nuevo no borra la copia
  assert.equal(storage.raw(result.backupKey), '{esto no es json');
});

test('un documento sin versión también se aparta', () => {
  const backend = createMemoryBackend();
  backend.setItem(KEY, JSON.stringify({ nombre: 'Ana' }));
  const result = createStorage({ backend }).load(KEY, V1);
  assert.equal(result.status, 'corrupt');
  assert.equal(result.reason, 'sin-version');
});

test('datos de una versión más nueva: no se leen ni se sobrescriben', () => {
  const backend = createMemoryBackend();
  const futuro = JSON.stringify({ v: 3, extra: true });
  backend.setItem(KEY, futuro);
  const storage = createStorage({ backend });
  assert.deepEqual(storage.load(KEY, V1), { status: 'newer', value: null, foundVersion: 3 });
  assert.deepEqual(storage.save(KEY, { v: 1 }), { ok: false, persisted: false, reason: 'datos-mas-nuevos' });
  assert.equal(storage.raw(KEY), futuro);
  assert.equal(storage.save(KEY, { v: 1 }, { force: true }).ok, true); // solo si alguien lo decide
});

test('migración v1 → v2 conserva los datos, deja copia y no se repite', () => {
  const backend = createMemoryBackend();
  const viejo = JSON.stringify({ v: 1, profile: { name: 'Ana' }, stars: 2 });
  backend.setItem(KEY, viejo);
  const storage = createStorage({ backend });
  const schema = {
    version: 2,
    migrations: { 1: (doc) => ({ ...doc, settings: { theme: 'dark' } }) },
  };
  const result = storage.load(KEY, schema);
  assert.equal(result.status, 'migrated');
  assert.equal(result.fromVersion, 1);
  assert.deepEqual(result.value, { v: 2, profile: { name: 'Ana' }, stars: 2, settings: { theme: 'dark' } });
  assert.equal(storage.raw(`${KEY}~pre-v1`), viejo);
  assert.equal(JSON.parse(storage.raw(KEY)).v, 2);
  assert.equal(storage.load(KEY, schema).status, 'ok');
});

test('migración en cadena v1 → v2 → v3', () => {
  const backend = createMemoryBackend();
  backend.setItem(KEY, JSON.stringify({ v: 1, n: 1 }));
  const schema = {
    version: 3,
    migrations: { 1: (d) => ({ ...d, n: d.n + 1 }), 2: (d) => ({ ...d, n: d.n * 10 }) },
  };
  assert.deepEqual(createStorage({ backend }).load(KEY, schema).value, { v: 3, n: 20 });
});

test('migración que falta, que lanza o que devuelve basura: se aparta y no se pierde', () => {
  const cases = [
    [{ version: 2 }, /falta-migracion-v1/],
    [{ version: 2, migrations: { 1: () => { throw new Error('boom'); } } }, /fallo: boom/],
    [{ version: 2, migrations: { 1: () => 'texto' } }, /invalida/],
  ];
  for (const [schema, pattern] of cases) {
    const backend = createMemoryBackend();
    backend.setItem(KEY, JSON.stringify({ v: 1 }));
    const result = createStorage({ backend }).load(KEY, schema);
    assert.equal(result.status, 'corrupt');
    assert.match(result.reason, pattern);
    assert.equal(backend.getItem(KEY), JSON.stringify({ v: 1 })); // el original sigue ahí
  }
});

test('validate: los documentos con problemas se apartan con el motivo', () => {
  const backend = createMemoryBackend();
  backend.setItem(KEY, JSON.stringify({ v: 1 }));
  const schema = { version: 1, validate: (doc) => (doc.profile ? [] : ['falta profile']) };
  const result = createStorage({ backend }).load(KEY, schema);
  assert.equal(result.status, 'corrupt');
  assert.match(result.reason, /falta profile/);
});

test('sin localStorage la app sigue funcionando en memoria y lo dice', () => {
  const storage = createStorage({ backend: null });
  assert.deepEqual(storage.status(), { mode: 'memory', reason: 'no-disponible' });
  assert.deepEqual(storage.save(KEY, { v: 1, x: 1 }), { ok: true, persisted: false, reason: 'no-disponible' });
  assert.deepEqual(storage.load(KEY, V1).value, { v: 1, x: 1 });
  assert.deepEqual(storage.list(), [KEY]);
});

test('detectBackend devuelve null si el navegador bloquea el acceso', () => {
  const bloqueado = { get localStorage() { throw new Error('SecurityError'); } };
  assert.equal(detectBackend(bloqueado), null);
  assert.equal(detectBackend({}), null);
  const ok = createMemoryBackend();
  assert.equal(detectBackend({ localStorage: ok }), ok);
});

test('cuota llena: el valor queda en memoria, se avisa y se recupera al poder guardar', () => {
  const backend = createFlakyBackend();
  const storage = createStorage({ backend });
  const avisos = [];
  storage.onModeChange((status) => avisos.push(status));

  backend.failWith = quotaError();
  const fallo = storage.save(KEY, { v: 1, n: 1 });
  assert.deepEqual(fallo, { ok: true, persisted: false, reason: 'cuota-llena' });
  assert.deepEqual(storage.load(KEY, V1).value, { v: 1, n: 1 }); // la sesión sigue funcionando
  storage.save(KEY, { v: 1, n: 2 }); // segundo fallo: no repite el aviso
  assert.deepEqual(avisos, [{ mode: 'memory', reason: 'cuota-llena' }]);

  backend.failWith = null;
  assert.equal(storage.save(KEY, { v: 1, n: 3 }).persisted, true);
  assert.deepEqual(avisos.at(-1), { mode: 'persistent', reason: null });
  assert.equal(JSON.parse(backend.getItem(KEY)).n, 3);
});

test('otro tipo de error de escritura se reporta como no-disponible', () => {
  const backend = createFlakyBackend();
  backend.failWith = new Error('SecurityError');
  assert.equal(createStorage({ backend }).save(KEY, { v: 1 }).reason, 'no-disponible');
});

test('list: filtra por prefijo, ordena y no muestra copias de respaldo', () => {
  const backend = createMemoryBackend();
  const storage = createStorage({ backend });
  const k2 = storageKey({ profile: 'p2', competence: 'pseint', domain: 'progress' });
  storage.save(k2, { v: 1 });
  storage.save(KEY, { v: 1 });
  backend.setItem('otra-app:dato', 'x');
  backend.setItem(`${KEY}~corrupt`, '{');
  assert.deepEqual(storage.list(), [KEY, k2]);
  assert.deepEqual(storage.list('aprende:v1:p2:'), [k2]);
});

test('remove borra la clave y su estado en memoria', () => {
  const storage = createStorage({ backend: createMemoryBackend() });
  storage.save(KEY, { v: 1 });
  storage.remove(KEY);
  assert.equal(storage.load(KEY, V1).status, 'empty');
});

test('un almacén que lanza al leer no rompe la app', () => {
  const backend = { getItem() { throw new Error('boom'); }, setItem() {}, removeItem() {}, key: () => null, length: 0 };
  assert.equal(createStorage({ backend }).load(KEY, V1).status, 'empty');
});
