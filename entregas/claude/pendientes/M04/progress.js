// Recuerda en qué pantalla quedó cada lección.
// Guarda dos datos: el índice (`at`, el formato original) y el id estable de la pantalla (`ids`).
// Al recuperar manda el id; si ya no existe, se usa el índice; si tampoco sirve, la primera pantalla.
// `ids` es una clave nueva dentro de la versión 1: los guardados viejos (solo `at`) siguen sirviendo.
import { storage, storageKey } from '../core/index.js';

const KEY = storageKey({ profile: 'local', competence: 'pseint', domain: 'lecciones' });
const SCHEMA = { version: 1 };
const read = () => storage.load(KEY, SCHEMA).value ?? { v: 1 };

// Un guardado dañado no puede romper la lección: lo que no sea un objeto simple se toma como vacío.
const table = (value) => (value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {});

export const savedScreen = (lessonId) => table(read().at)[lessonId] ?? 0;

export function savedScreenId(lessonId) {
  const id = table(read().ids)[lessonId];
  return typeof id === 'string' ? id : null;
}

// Índice de la pantalla donde retomar: primero por id, luego por índice, si no la primera.
export function resolveSavedScreen(lessonId, screens) {
  const id = savedScreenId(lessonId);
  const byId = id === null ? -1 : screens.findIndex((screen) => screen.id === id);
  if (byId >= 0) return byId;
  const index = savedScreen(lessonId);
  return Number.isInteger(index) && index >= 0 && index < screens.length ? index : 0;
}

// Guarda la posición de una lección y conserva todo lo demás del documento.
// Sin `screenId` se descarta el id anterior: si no, mandaría sobre un índice más nuevo.
export function saveScreen(lessonId, index, screenId) {
  const doc = read();
  const ids = { ...table(doc.ids) };
  if (typeof screenId === 'string') ids[lessonId] = screenId;
  else delete ids[lessonId];
  const safeIndex = Math.max(0, Math.trunc(Number(index)) || 0);
  return storage.save(KEY, { ...doc, at: { ...table(doc.at), [lessonId]: safeIndex }, ids });
}

// Al terminar la lección: la próxima vez empieza de nuevo.
export const clearSavedScreen = (lessonId) => saveScreen(lessonId, 0);
