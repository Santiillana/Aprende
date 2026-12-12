import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContentLoader } from '../../src/engine/content-loader.js';

// "fetch" de mentira: lee del disco.
const fetchFn = async (url) => {
  try {
    const text = await readFile(new URL(`../../${url}`, import.meta.url), 'utf8');
    return { ok: true, status: 200, json: async () => JSON.parse(text) };
  } catch {
    return { ok: false, status: 404 };
  }
};
const loader = createContentLoader({ fetchFn });

test('carga el juego y la lección de ejemplo', async () => {
  const game = await loader.loadGame('pseint');
  assert.equal(game.levels[0].name, 'La Bodega');
  const lesson = await loader.loadLesson(game.levels[0].lessons[0]);
  assert.equal(lesson.screens.length, 6);
  assert.ok(await loader.loadScene('pseint', lesson.screens[1].scene));
  assert.ok(await loader.loadExercise(lesson.screens[2].exerciseId));
});

test('los errores dicen archivo y arreglo', async () => {
  await assert.rejects(loader.loadLesson('pseint.l02.no-existe'), /no-existe\.json.*Cómo arreglarlo/);
  await assert.rejects(loader.loadLesson('../secreto'), /id no válido/);
});
