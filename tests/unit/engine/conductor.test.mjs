import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createConductor } from '../../../src/engine/scene/conductor.js';

const file = new URL('../../../content/games/pseint/traces/pseint.l02.demo.json', import.meta.url);
const trace = JSON.parse(readFileSync(file, 'utf8'));

test('avanzar, retroceder y saltar dejan el mismo estado', () => {
  const seen = [];
  const conductor = createConductor({ emit: () => {} });
  conductor.attach({ id: 'spy', render: (s) => seen.push(s), reset: () => {} });
  conductor.load(trace);
  for (let i = 0; i < 6; i += 1) conductor.step();
  const forward = seen.at(-1);
  conductor.seek(11);
  conductor.seek(7);
  conductor.back();
  assert.deepEqual(seen.at(-1), forward);
  assert.deepEqual(forward.output, ['3500']);
});
