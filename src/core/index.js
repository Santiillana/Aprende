// API pública del núcleo (M02). Las demás carpetas importan SOLO de aquí:
//   import { bus, store } from '../core/index.js';
//
// Exporta instancias listas para usar (la app) y fábricas (pruebas, o varias instancias).

import { createA11y } from './a11y.js';
import { createBus } from './bus.js';
import { createRouter } from './router.js';
import { createStorage, storageKey } from './storage.js';
import { createStore } from './store.js';

export const bus = createBus();
export const store = createStore({});
export const storage = createStorage();
export const router = createRouter();
export const a11y = createA11y();

export { createA11y, createBus, createRouter, createStorage, createStore, storageKey };
export { isDevelopment } from './dev.js';
export { EVENT_CATALOG, EVENT_NAMES } from './events.js';
export { createMemoryBackend } from './storage-backend.js';
