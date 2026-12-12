import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backward, clampScreen, forward } from '../../../src/engine/position.js';

const screens = [{ steps: [{}, {}] }, {}];

test('avanza por sub-pasos y luego por pantallas', () => {
  assert.deepEqual(forward(screens, { screen: 0, step: 0 }), { screen: 0, step: 1 });
  assert.deepEqual(forward(screens, { screen: 0, step: 1 }), { screen: 1, step: 0 });
  assert.equal(forward(screens, { screen: 1, step: 0 }), null);
});

test('retrocede al último sub-paso anterior y no se sale', () => {
  assert.deepEqual(backward(screens, { screen: 1, step: 0 }), { screen: 0, step: 1 });
  assert.deepEqual(backward(screens, { screen: 0, step: 0 }), { screen: 0, step: 0 });
  assert.equal(clampScreen(screens, 99), 1);
});
