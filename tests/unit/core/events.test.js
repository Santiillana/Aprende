import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EVENT_CATALOG, EVENT_NAMES, isKnownEvent, missingPayloadKeys } from '../../../src/core/events.js';

// Los 14 eventos de la sección 5.5 del diseño. Si esta lista cambia, es un cambio de contrato.
const SECTION_5_5 = [
  'lesson:start', 'lesson:screen', 'lesson:complete',
  'trace:step', 'trace:end',
  'exercise:attempt', 'exercise:solved',
  'concept:unlocked', 'review:done',
  'level:unlocked', 'boss:phase', 'boss:defeated',
  'progress:changed', 'settings:changed',
];

test('el catálogo coincide con la sección 5.5 del diseño', () => {
  assert.deepEqual([...EVENT_NAMES].sort(), [...SECTION_5_5].sort());
});

test('el catálogo no se puede modificar', () => {
  assert.throws(() => {
    EVENT_CATALOG['otro:evento'] = [];
  }, TypeError);
  assert.throws(() => {
    EVENT_CATALOG['lesson:start'].push('x');
  }, TypeError);
});

test('isKnownEvent acepta solo nombres del catálogo', () => {
  assert.equal(isKnownEvent('lesson:start'), true);
  assert.equal(isKnownEvent('lesson:started'), false);
  for (const trampa of ['toString', '__proto__', 'constructor', '', null, undefined, 7]) {
    assert.equal(isKnownEvent(trampa), false, String(trampa));
  }
});

test('missingPayloadKeys dice qué claves faltan', () => {
  assert.deepEqual(missingPayloadKeys('lesson:start', { lessonId: 'a' }), []);
  assert.deepEqual(missingPayloadKeys('boss:phase', { bossId: 'x' }), ['phase']);
  assert.deepEqual(missingPayloadKeys('boss:phase', undefined), ['bossId', 'phase']);
  assert.deepEqual(missingPayloadKeys('boss:phase', [1, 2]), ['bossId', 'phase']);
  assert.deepEqual(missingPayloadKeys('lesson:start', { lessonId: undefined }), ['lessonId']);
  assert.deepEqual(missingPayloadKeys('trace:end', undefined), []);
});
