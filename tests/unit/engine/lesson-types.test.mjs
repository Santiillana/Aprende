import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = new URL('../../../content/games/pseint/lessons/pseint.l02.variables.json', import.meta.url);

test('la lección de prueba usa los 6 tipos de pantalla (M04)', () => {
  const types = new Set(JSON.parse(readFileSync(file, 'utf8')).screens.map((s) => s.type));
  assert.equal(types.size, 6);
});
