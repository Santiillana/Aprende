// Prueba de humo del sistema de diseño (M01): archivos, reglas de código y que todo se sirva bien.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDevServer } from '../../tools/dev-server.js';

const root = fileURLToPath(new URL('../..', import.meta.url));
const uiDir = join(root, 'src/ui');
const read = (path) => readFileSync(join(root, path), 'utf8');
const CONCEPTS = ['variable', 'input', 'output', 'operation', 'condition', 'loop', 'list', 'function'];

function filesIn(dir, pattern) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesIn(path, pattern);
    return pattern.test(entry.name) ? [path] : [];
  });
}

const uiFiles = filesIn(uiDir, /\.(css|js)$/);

test('ui.css importa solo archivos que existen', () => {
  const imports = [...read('src/ui/ui.css').matchAll(/@import url\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(imports.length >= 10);
  for (const file of imports) assert.ok(existsSync(join(uiDir, file)), `ui.css importa ${file} y no existe`);
});

test('cada fuente de fonts.css existe y es un archivo woff2 de verdad', () => {
  const urls = [...read('src/ui/fonts.css').matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]);
  assert.equal(urls.length, 4);
  for (const url of urls) {
    const file = join(uiDir, url);
    assert.ok(existsSync(file), `falta la fuente ${url}`);
    assert.equal(readFileSync(file).subarray(0, 4).toString('latin1'), 'wOF2', `${url} no es woff2`);
  }
});

test('las licencias de las fuentes viajan con las fuentes', () => {
  for (const name of ['atkinson-hyperlegible', 'jetbrains-mono']) {
    assert.ok(existsSync(join(root, `assets/fonts/LICENSE-${name}.txt`)), `falta la licencia de ${name}`);
  }
});

test('ningún color se escribe fuera de tokens.css', () => {
  const colorLiteral = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|hwb|oklch|oklab|color-mix)\(/;
  for (const file of uiFiles.filter((f) => f.endsWith('.css') && !f.endsWith('tokens.css'))) {
    const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, colorLiteral, `${relative(root, file)} escribe un color; usa var(--token)`);
  }
});

test('archivos de src/ui de 300 líneas o menos', () => {
  for (const file of [...uiFiles, join(root, 'styleguide.html')]) {
    const lines = readFileSync(file, 'utf8').split('\n').length;
    assert.ok(lines <= 300, `${relative(root, file)} tiene ${lines} líneas`);
  }
});

test('las páginas no usan estilos en línea', () => {
  for (const page of ['index.html', 'styleguide.html']) assert.doesNotMatch(read(page), /\sstyle=/, page);
});

test('base.css define el foco visible y tokens.css respeta «menos movimiento»', () => {
  assert.match(read('src/ui/base.css'), /:focus-visible\s*\{[^}]*outline/);
  assert.match(read('src/ui/tokens.css'), /prefers-reduced-motion:\s*reduce/);
});

test('cada concepto tiene color en los tokens, clase .tone y icono', () => {
  const tokens = read('src/ui/tokens.css');
  const concept = read('src/ui/components/concept.css');
  const sprite = read('assets/icons/sprite.svg');
  for (const name of CONCEPTS) {
    assert.match(tokens, new RegExp(`--c-${name}:`), `falta --c-${name}`);
    assert.match(tokens, new RegExp(`--c-${name}-soft:`), `falta --c-${name}-soft`);
    assert.match(concept, new RegExp(`\\.tone-${name}\\s*\\{`), `falta .tone-${name}`);
    assert.match(sprite, new RegExp(`<symbol id="i-${name}"`), `falta el icono i-${name}`);
  }
});

test('styleguide.html: iconos existentes, ids únicos y enlaces a archivos reales', () => {
  const html = read('styleguide.html');
  const sprite = read('assets/icons/sprite.svg');
  for (const [, id] of html.matchAll(/sprite\.svg#(i-[\w-]+)/g)) {
    assert.match(sprite, new RegExp(`<symbol id="${id}"`), `styleguide usa ${id} y no está en el sprite`);
  }
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'hay ids repetidos');
  for (const [, id] of html.matchAll(/aria-(?:labelledby|controls)="([^"]+)"/g)) {
    assert.ok(ids.includes(id), `aria apunta a #${id} y no existe`);
  }
  for (const [, file] of html.matchAll(/(?:href|src)="((?:src|assets)\/[^"#]+)/g)) {
    assert.ok(existsSync(join(root, file)), `styleguide enlaza ${file} y no existe`);
  }
});

test('el sitio sirve la guía de estilo, el CSS, el sprite y las fuentes con su tipo', async () => {
  const server = createDevServer(root);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const expected = {
      '/styleguide.html': /text\/html/,
      '/src/ui/ui.css': /text\/css/,
      '/src/ui/index.js': /text\/javascript/,
      '/assets/icons/sprite.svg': /image\/svg\+xml/,
      '/assets/fonts/atkinson-hyperlegible-latin-400-normal.woff2': /font\/woff2/,
    };
    for (const [path, type] of Object.entries(expected)) {
      const res = await fetch(base + path);
      assert.equal(res.status, 200, path);
      assert.match(res.headers.get('content-type'), type, path);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('todo var(--nombre) sin valor de respaldo está definido en algún CSS', () => {
  const css = uiFiles
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
    .join('\n');
  const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  const used = [...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]);
  assert.ok(used.length > 100);
  for (const name of new Set(used)) assert.ok(defined.has(name), `se usa var(${name}) y nadie la define`);
});
