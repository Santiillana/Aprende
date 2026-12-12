import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBus } from '../../../src/core/bus.js';

const strictBus = () => createBus({ strict: true });

test('entrega el dato y el nombre del evento a quien escucha', () => {
  const bus = strictBus();
  const received = [];
  bus.on('lesson:start', (data, name) => received.push([data, name]));
  const delivered = bus.emit('lesson:start', { lessonId: 'pseint.l02.variables' });
  assert.equal(delivered, 1);
  assert.deepEqual(received, [[{ lessonId: 'pseint.l02.variables' }, 'lesson:start']]);
});

test('on devuelve la función para cancelar y off hace lo mismo', () => {
  const bus = strictBus();
  let calls = 0;
  const fn = () => { calls += 1; };
  const cancel = bus.on('trace:end', fn);
  bus.emit('trace:end');
  cancel();
  bus.emit('trace:end');
  assert.equal(calls, 1);
  bus.on('trace:end', fn);
  bus.off('trace:end', fn);
  assert.equal(bus.listenerCount('trace:end'), 0);
});

test('once escucha una sola vez', () => {
  const bus = strictBus();
  let calls = 0;
  bus.once('trace:end', () => { calls += 1; });
  bus.emit('trace:end');
  bus.emit('trace:end');
  assert.equal(calls, 1);
});

test('la misma función no se suscribe dos veces al mismo evento', () => {
  const bus = strictBus();
  let calls = 0;
  const fn = () => { calls += 1; };
  bus.on('trace:end', fn);
  bus.on('trace:end', fn);
  bus.emit('trace:end');
  assert.equal(calls, 1);
});

test('los métodos funcionan sueltos (sin el punto)', () => {
  const { on, emit } = strictBus();
  let calls = 0;
  on('trace:end', () => { calls += 1; });
  emit('trace:end');
  assert.equal(calls, 1);
});

test('en desarrollo, un evento fuera del catálogo lanza (al emitir y al escuchar)', () => {
  const bus = strictBus();
  assert.throws(() => bus.emit('lesson:started', {}), /Evento desconocido «lesson:started»/);
  assert.throws(() => bus.on('lesson:started', () => {}), /Evento desconocido/);
  assert.throws(() => bus.emit('toString'), /Evento desconocido/);
});

test('en desarrollo, un dato sin las claves obligatorias lanza con un mensaje claro', () => {
  const bus = strictBus();
  assert.throws(() => bus.emit('lesson:start', {}), /«lessonId»/);
  assert.throws(() => bus.emit('boss:phase', { bossId: 'x' }), /«phase»/);
  const cyclic = {};
  cyclic.self = cyclic;
  assert.throws(() => bus.emit('lesson:start', cyclic), /no se puede mostrar/);
});

test('en producción, un evento desconocido se ignora y se avisa una sola vez', () => {
  const warnings = [];
  const bus = createBus({ strict: false, warn: (m) => warnings.push(m) });
  assert.equal(bus.emit('lesson:started', {}), 0);
  assert.equal(bus.emit('lesson:started', {}), 0);
  assert.equal(warnings.length, 1);
  assert.equal(typeof bus.on('lesson:started', () => {}), 'function'); // cancelar no hace nada y no falla
});

test('en producción, no se revisa el dato (la app no se cae por un dato incompleto)', () => {
  const bus = createBus({ strict: false });
  let received;
  bus.on('lesson:start', (data) => { received = data; });
  bus.emit('lesson:start', {});
  assert.deepEqual(received, {});
});

test('un oyente que falla no impide que los demás reciban el evento (producción)', () => {
  const errors = [];
  const bus = createBus({ strict: false, onError: (e) => errors.push(e) });
  let reached = false;
  bus.on('trace:end', () => { throw new Error('roto'); });
  bus.on('trace:end', () => { reached = true; });
  bus.emit('trace:end');
  assert.equal(reached, true);
  assert.equal(errors.length, 1);
  assert.match(errors[0].message, /roto/);
});

test('en desarrollo, el error del oyente se relanza, pero después de avisar a todos', () => {
  const bus = strictBus();
  let reached = false;
  bus.on('trace:end', () => { throw new Error('roto'); });
  bus.on('trace:end', () => { reached = true; });
  assert.throws(() => bus.emit('trace:end'), /roto/);
  assert.equal(reached, true);
});

test('quien se cancela durante la emisión ya no recibe ese evento', () => {
  const bus = strictBus();
  const calls = [];
  let cancelSecond;
  bus.on('trace:end', () => { calls.push('a'); cancelSecond(); });
  cancelSecond = bus.on('trace:end', () => calls.push('b'));
  bus.emit('trace:end');
  assert.deepEqual(calls, ['a']);
});

test('un oyente que emite lo mismo que escucha se corta con un error claro', () => {
  const bus = strictBus();
  bus.on('progress:changed', () => bus.emit('progress:changed'));
  assert.throws(() => bus.emit('progress:changed'), /Ciclo en bus\.emit/);
});

test('exige una función como oyente', () => {
  const bus = strictBus();
  assert.throws(() => bus.on('trace:end', 'no soy función'), TypeError);
  assert.throws(() => bus.once('trace:end'), TypeError);
});

test('clear quita todos los oyentes', () => {
  const bus = strictBus();
  bus.on('trace:end', () => {});
  bus.clear();
  assert.equal(bus.listenerCount('trace:end'), 0);
});
