// Catálogo de eventos del bus (sección 5.5 del diseño).
// Cada evento declara las claves que su dato (payload) debe traer como mínimo.
// Agregar o quitar un evento es un cambio de contrato: se anota en docs/DECISIONS.md.

const CATALOG = {
  'lesson:start': ['lessonId'],
  'lesson:screen': ['lessonId', 'screenId'],
  'lesson:complete': ['lessonId'],
  'trace:step': ['index'],
  'trace:end': [],
  'exercise:attempt': ['exerciseId', 'correct'],
  'exercise:solved': ['exerciseId'],
  'concept:unlocked': ['conceptId'],
  'review:done': [],
  'level:unlocked': ['levelId'],
  'boss:phase': ['bossId', 'phase'],
  'boss:defeated': ['bossId'],
  'progress:changed': [],
  'settings:changed': [],
};

export const EVENT_CATALOG = Object.freeze(
  Object.fromEntries(Object.entries(CATALOG).map(([name, keys]) => [name, Object.freeze([...keys])])),
);

export const EVENT_NAMES = Object.freeze(Object.keys(EVENT_CATALOG));

export function isKnownEvent(name) {
  return typeof name === 'string' && Object.hasOwn(EVENT_CATALOG, name);
}

/** Claves obligatorias que le faltan al dato recibido (arreglo vacío si está completo). */
export function missingPayloadKeys(name, data) {
  const required = EVENT_CATALOG[name] ?? [];
  if (required.length === 0) return [];
  const isObject = data !== null && typeof data === 'object' && !Array.isArray(data);
  if (!isObject) return [...required];
  return required.filter((key) => !(key in data) || data[key] === undefined);
}
