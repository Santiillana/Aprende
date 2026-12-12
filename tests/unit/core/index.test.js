import assert from 'node:assert/strict';
import { test } from 'node:test';

test('el índice público se puede importar en Node y trae lo que dice el contrato', async () => {
  const core = await import('../../../src/core/index.js');
  for (const name of ['bus', 'store', 'storage', 'router', 'a11y']) {
    assert.equal(typeof core[name], 'object', name);
  }
  for (const name of ['createBus', 'createStore', 'createStorage', 'createRouter', 'createA11y', 'storageKey']) {
    assert.equal(typeof core[name], 'function', name);
  }
  assert.equal(core.EVENT_NAMES.length, 14);
  assert.equal(typeof core.bus.on, 'function');
  assert.equal(typeof core.store.update, 'function');
  assert.equal(typeof core.storage.load, 'function');
  assert.equal(typeof core.router.go, 'function');
});

test('las instancias del índice no comparten estado con las fábricas', async () => {
  const { bus, store, createBus, createStore } = await import('../../../src/core/index.js');
  const otherBus = createBus({ strict: true });
  let calls = 0;
  otherBus.on('trace:end', () => { calls += 1; });
  bus.emit('trace:end');
  assert.equal(calls, 0);
  store.set('a', 1);
  assert.equal(createStore({}).get('a'), undefined);
});
