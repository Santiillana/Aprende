// Pruebas del chequeo de importaciones: cada regla tiene un caso bueno y uno malo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkImports } from '../../tools/check-imports.js';

// Crea un proyecto temporal con los archivos dados y devuelve las violaciones.
function run(files) {
  const root = mkdtempSync(join(tmpdir(), 'aprende-'));
  try {
    for (const [path, code] of Object.entries(files)) {
      const full = join(root, 'src', path);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, code);
    }
    return checkImports(join(root, 'src'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('src vacío no tiene violaciones', () => {
  assert.deepEqual(run({}), []);
});

test('permite importar una capa inferior por su index.js', () => {
  const result = run({
    'core/index.js': 'export const a = 1;',
    'ui/button.js': "import { a } from '../core/index.js';",
  });
  assert.deepEqual(result, []);
});

test('permite importar dentro de la propia carpeta', () => {
  const result = run({
    'core/index.js': "export * from './bus.js';",
    'core/bus.js': 'export const bus = {};',
  });
  assert.deepEqual(result, []);
});

test('prohíbe importar de una capa superior', () => {
  const result = run({
    'engine/index.js': 'export const e = 1;',
    'ui/button.js': "import { e } from '../engine/index.js';",
  });
  assert.equal(result.length, 1);
  assert.match(result[0].message, /capa superior/);
});

test('prohíbe saltarse el index.js de otra carpeta', () => {
  const result = run({
    'core/bus.js': 'export const bus = {};',
    'ui/button.js': "import { bus } from '../core/bus.js';",
  });
  assert.equal(result.length, 1);
  assert.match(result[0].message, /index\.js/);
});

test('pseint y flow son librerías puras', () => {
  const result = run({
    'core/index.js': 'export const a = 1;',
    'pseint/index.js': "import { a } from '../core/index.js';",
    'flow/index.js': "import { a } from '../core/index.js';",
  });
  assert.equal(result.length, 2);
  assert.match(result[0].message, /librería pura/);
});

test('cualquier capa puede usar pseint por su index.js', () => {
  const result = run({
    'pseint/index.js': 'export const p = 1;',
    'engine/runner.js': "import { p } from '../pseint/index.js';",
  });
  assert.deepEqual(result, []);
});

test('prohíbe dependencias externas y de red', () => {
  const result = run({
    'core/a.js': "import fs from 'node:fs';",
    'core/b.js': "import x from 'https://cdn.example.com/x.js';",
  });
  assert.equal(result.length, 2);
  assert.match(result[0].message, /dependencia externa/);
});

test('detecta importaciones dinámicas y de varias líneas', () => {
  const result = run({
    'engine/index.js': 'export const e = 1;',
    'core/a.js': "const m = await import('../engine/index.js');",
    'core/b.js': "import {\n  e,\n} from '../engine/index.js';",
  });
  assert.equal(result.length, 2);
  assert.equal(result.find((v) => v.file.endsWith('b.js')).line, 1);
});

test('ignora importaciones que están dentro de comentarios', () => {
  const result = run({
    'engine/index.js': 'export const e = 1;',
    'core/a.js': "// import { e } from '../engine/index.js';\n/* import '../engine/index.js'; */",
  });
  assert.deepEqual(result, []);
});

test('ninguna carpeta importa src/app.js', () => {
  const result = run({
    'app.js': 'export const app = 1;',
    'game/index.js': "import { app } from '../app.js';",
  });
  assert.equal(result.length, 1);
  assert.match(result[0].message, /app\.js/);
});

test('app.js puede importar de cualquier capa por su index.js', () => {
  const result = run({
    'game/index.js': 'export const g = 1;',
    'app.js': "import { g } from './game/index.js';",
  });
  assert.deepEqual(result, []);
});
