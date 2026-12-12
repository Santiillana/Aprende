// Prueba de humo: el servidor local sirve index.html y bloquea rutas peligrosas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createDevServer } from '../../tools/dev-server.js';

const root = fileURLToPath(new URL('../..', import.meta.url));

async function withServer(fn) {
  const server = createDevServer(root);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('sirve la página principal con título', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/html/);
    assert.match(await res.text(), /<title>Aprende/);
  });
});

test('responde 404 si el archivo no existe', async () => {
  await withServer(async (base) => {
    assert.equal((await fetch(`${base}/no-existe.js`)).status, 404);
  });
});

test('no sirve carpetas ocultas como .git', async () => {
  await withServer(async (base) => {
    assert.equal((await fetch(`${base}/.git/config`)).status, 404);
  });
});

test('index.html cumple lo mínimo: idioma, viewport, título y aviso', () => {
  const html = readFileSync(`${root}/index.html`, 'utf8');
  assert.match(html, /<html lang="es">/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /no está afiliada a PSeInt/);
  assert.doesNotMatch(html, /style=/);
});
