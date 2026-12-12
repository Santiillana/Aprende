// Funciones puras de storage.js: validar la forma de un documento y subirlo de versión.

import { isPlainObject } from './state-utils.js';

/** Un documento guardado es un objeto simple con `v` entera ≥ 1. */
export function isVersionedDoc(doc) {
  return isPlainObject(doc) && Number.isInteger(doc.v) && doc.v >= 1;
}

export function assertSchema(schema) {
  if (!schema || !Number.isInteger(schema.version) || schema.version < 1) {
    throw new TypeError('storage.load necesita un esquema { version, migrations?, validate? } con version entera ≥ 1.');
  }
}

/**
 * Sube el documento versión por versión con `schema.migrations[vOrigen]`.
 * La migración devuelve el documento nuevo (sin preocuparse de `v`: se pone solo).
 * @returns {{doc: object} | {failure: string}}
 */
export function runMigrations(doc, schema) {
  let current = doc;
  while (current.v < schema.version) {
    const step = schema.migrations?.[current.v];
    if (typeof step !== 'function') return { failure: `falta-migracion-v${current.v}` };
    let result;
    try {
      result = step(current);
    } catch (error) {
      return { failure: `migracion-v${current.v}-fallo: ${error?.message ?? error}` };
    }
    if (!isPlainObject(result)) return { failure: `migracion-v${current.v}-invalida` };
    current = { ...result, v: current.v + 1 };
  }
  return { doc: current };
}

/** Problemas según `schema.validate(doc)` (arreglo de textos; vacío = válido). */
export function validationProblems(doc, schema) {
  const problems = schema.validate?.(doc) ?? [];
  return Array.isArray(problems) ? problems : [String(problems)];
}
