// Demo del núcleo (M02): una tarjeta por pieza. Solo importa la API pública (src/core/index.js).
// Todo el texto se escribe con textContent (nunca HTML).

import {
  a11y, bus, createMemoryBackend, createStorage, isDevelopment, router, storageKey, store,
} from '../src/core/index.js';

const $ = (id) => document.getElementById(id);
const logs = new Map();

/** Agrega una línea al registro de una tarjeta (las últimas 6). */
function log(id, text) {
  const lines = [...(logs.get(id) ?? []), text].slice(-6);
  logs.set(id, lines);
  $(id).textContent = lines.join('\n');
}

/** Ejecuta `fn` y cuenta qué pasó, lance o no una excepción. */
function attempt(id, label, fn) {
  try {
    fn();
    log(id, `${label}: no lanzó (¿modo producción?)`);
  } catch (error) {
    log(id, `${label}: ERROR → ${error.message}`);
  }
}

function initBus() {
  $('mode').textContent = isDevelopment() ? 'desarrollo (los errores lanzan)' : 'producción (los errores solo avisan)';
  bus.on('lesson:start', (data) => log('bus-log', `lesson:start recibido → ${JSON.stringify(data)}`));
  $('bus-ok').addEventListener('click', () => {
    bus.emit('lesson:start', { lessonId: 'pseint.l02.variables' });
  });
  $('bus-unknown').addEventListener('click', () => {
    attempt('bus-log', 'emitir lesson:started', () => bus.emit('lesson:started', {}));
  });
  $('bus-missing').addEventListener('click', () => {
    attempt('bus-log', 'emitir lesson:start sin lessonId', () => bus.emit('lesson:start', {}));
  });
}

const countOf = () => store.get(['demo', 'count']);

function initStore() {
  store.set(['demo', 'count'], 0);
  store.watch((state) => state.demo.count, (count) => {
    $('store-count').textContent = String(count);
    $('store-state').textContent = JSON.stringify(store.get(), null, 2);
  }, { immediate: true });
  $('store-inc').addEventListener('click', () => store.set(['demo', 'count'], countOf() + 1));
  $('store-reset').addEventListener('click', () => store.set(['demo', 'count'], 0));
  $('store-mutate').addEventListener('click', () => {
    attempt('store-log', 'modificar el estado por fuera', () => {
      store.get('demo').count = 999;
    });
  });
}

const STORAGE_KEY = storageKey({ profile: 'demo', competence: 'core', domain: 'demo' });
const SCHEMA = { version: 1 };
let storage = null;
let stopListening = () => {};

/** Un almacén cuya escritura siempre falla por cuota llena (para ver el aviso). */
function fullBackend() {
  const backend = Object.create(createMemoryBackend());
  backend.setItem = () => {
    const error = new Error('Cuota llena');
    error.name = 'QuotaExceededError';
    throw error;
  };
  return backend;
}

function buildStorage(kind) {
  if (kind === 'none') return createStorage({ backend: null });
  if (kind === 'quota') return createStorage({ backend: fullBackend() });
  return createStorage();
}

/** Aviso visible (texto, no solo color) más anuncio para lectores de pantalla. */
function showNotice({ mode, reason }) {
  const text = mode === 'memory'
    ? `Atención: tu avance no se está guardando en este dispositivo (${reason}). Se perderá al cerrar la página.`
    : '';
  $('storage-notice').textContent = text;
  if (text) a11y.announce(text, { assertive: true });
}

function selectStorage(kind) {
  stopListening();
  storage = buildStorage(kind);
  stopListening = storage.onModeChange(showNotice);
  showNotice(storage.status());
  log('storage-log', `Almacén «${kind}» → ${JSON.stringify(storage.status())}`);
}

function initStorage() {
  selectStorage($('storage-kind').value);
  $('storage-kind').addEventListener('change', (event) => selectStorage(event.target.value));
  $('storage-save').addEventListener('click', () => {
    const result = storage.save(STORAGE_KEY, { v: 1, count: countOf() });
    log('storage-log', `guardar → ${JSON.stringify(result)}`);
  });
  $('storage-load').addEventListener('click', () => {
    log('storage-log', `leer → ${JSON.stringify(storage.load(STORAGE_KEY, SCHEMA))}`);
  });
  $('storage-remove').addEventListener('click', () => {
    storage.remove(STORAGE_KEY);
    log('storage-log', 'borrado');
  });
}

function initRouter() {
  router.define('home', '/').define('map', '/mapa').define('lesson', '/leccion/:id');
  router.onChange((route) => {
    $('route').textContent = JSON.stringify(route, null, 2);
  });
  router.start();
}

function showMotion() {
  const reduced = a11y.prefersReducedMotion();
  const attribute = document.documentElement.getAttribute('data-motion');
  $('a11y-state').textContent = `${reduced ? 'sí' : 'no'} (data-motion="${attribute}")`;
}

function initA11y() {
  $('a11y-announce').addEventListener('click', () => {
    const message = 'Ejercicio resuelto. ¡Bien hecho!';
    a11y.announce(message);
    log('a11y-log', `anunciado: «${message}»`);
  });
  $('a11y-focus').addEventListener('click', () => {
    log('a11y-log', `mover foco al título → ${a11y.moveFocus('#title')}`);
  });
  $('a11y-motion').addEventListener('change', (event) => a11y.setMotionPreference(event.target.value));
  a11y.onMotionChange(showMotion);
  showMotion();
}

initBus();
initStore();
initStorage();
initRouter();
initA11y();
