// Utilidades para que un oyente que falla no rompa a los demás, y para cortar ciclos.

/**
 * Ejecuta todas las llamadas aunque alguna lance un error.
 * - strict: al final relanza el error (o un AggregateError si fueron varios).
 * - no strict: cada error se entrega a `onError` y la app sigue.
 */
export function callAll(calls, { strict, onError }) {
  const errors = [];
  for (const call of calls) {
    try {
      call();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length === 0) return;
  if (strict) {
    throw errors.length === 1 ? errors[0] : new AggregateError(errors, 'Fallaron varios oyentes.');
  }
  errors.forEach((error) => onError(error));
}

/**
 * Crea un guardián de profundidad: envuelve una función y lanza si se anida
 * más de `limit` veces (un oyente que emite lo que él mismo escucha, por ejemplo).
 */
export function createDepthGuard(limit, label) {
  let depth = 0;
  return function guarded(fn) {
    if (depth >= limit) {
      throw new Error(
        `Ciclo en ${label}: más de ${limit} niveles anidados. ` +
          'Revisa si un oyente provoca de nuevo lo mismo que está escuchando.',
      );
    }
    depth += 1;
    try {
      return fn();
    } finally {
      depth -= 1;
    }
  };
}

/**
 * Ata los métodos al objeto para que se puedan usar sueltos:
 * `const { on } = bus;` sigue funcionando igual que `bus.on`.
 */
export function bindMethods(instance, names) {
  for (const name of names) instance[name] = instance[name].bind(instance);
  return instance;
}

export function defaultOnError(error) {
  console.error('[aprende] Error en un oyente:', error);
}
