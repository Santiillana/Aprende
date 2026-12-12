// Una lección buena (la de ejemplo) y una mala por cada regla.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readContent, validateContent } from '../../tools/validate-content.js';

const base = await readContent(fileURLToPath(new URL('../../content', import.meta.url)));
const G = 'games/pseint/';
const LESSON = `${G}lessons/pseint.l02.variables.json`;
const EXERCISE = `${G}exercises/pseint.l02.predecir-precio.json`;
const words = (n) => Array(n).fill('bla').join(' ');

function run(mutate) {
  const content = { ...base, files: structuredClone(base.files) };
  mutate(content.files.get(LESSON), content.files.get(EXERCISE));
  return validateContent(content);
}

test('el contenido de ejemplo pasa', () => {
  const { errors, warnings } = run(() => {});
  assert.deepEqual(errors, []);
  assert.match(warnings.join('\n'), /algorithm/);
});

const BAD = [
  ['esquema', (l) => delete l.title, /falta "title"/],
  ['id repetido', (l) => { l.screens[1].id = 's01'; }, /repetida/],
  ['referencia rota', (l) => { l.screens[2].exerciseId = 'pseint.l02.nada'; }, /no existe/],
  ['término sin glosario', (l) => { l.screens[0].newTerms = ['acumulador']; }, /no está en el glosario/],
  ['término antes de tiempo', (l) => { l.screens[0].steps[0].text = 'Las variables.'; }, /antes de explicarlo/],
  ['sin alt', (l) => delete l.screens[1].alt, /pantalla s02.*falta "alt"/],
  ['narración eterna', (l) => { l.screens[0].steps[0].text = words(51); }, /máximo 50/],
  ['dos términos', (l) => { l.screens[3].newTerms = ['variable', 'variable']; }, /admite máximo 1/],
  ['sin acción', (l) => l.screens.splice(2, 1), /más de 3 pantallas/],
  ['sin malentendido', (l) => { l.misconception = []; }, /malentendido/],
  ['dos pistas', (_, e) => e.hints.pop(), /3 pistas/],
  ['sin explain', (_, e) => delete e.explain, /porqué/],
  ['opción sin feedback', (_, e) => e.feedback.shift(), /no tiene retroalimentación/],
  ['color a mano', (l) => { l.screens[0].title = 'Rojo #ff0000'; }, /tokens/],
];

for (const [name, mutate, expected] of BAD) {
  test(`falla: ${name}`, () => {
    const output = run(mutate).errors.join('\n');
    assert.match(output, expected);
    assert.match(output, /content\/.+Cómo arreglarlo/);
  });
}

test('avisa desde 35 palabras sin fallar', () => {
  const { errors, warnings } = run((l) => { l.screens[0].steps[0].text = words(35); });
  assert.deepEqual(errors, []);
  assert.match(warnings.join('\n'), /35 palabras/);
});
