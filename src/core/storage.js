// Guardado con versión y migraciones sobre localStorage.
// Principios (8.6): el progreso guardado nunca se rompe.
//  - Si los datos están dañados, se apartan en una copia (`<clave>~corrupt`) y no se pierden.
//  - Si son de una versión más nueva que la app, no se sobrescriben.
//  - Si son de una versión vieja, se migran y se deja copia de lo anterior.
//  - Si localStorage no sirve, la app sigue en memoria temporal y avisa (onModeChange).

import { bindMethods } from './safe.js';
import { backendKeys, createMemoryBackend, detectBackend } from './storage-backend.js';
import { assertSchema, isVersionedDoc, runMigrations, validationProblems } from './storage-migrate.js';

const KEY_LAYOUT = 'v1'; // versión del formato de las CLAVES (no de los datos)
const PREFIX = `aprende:${KEY_LAYOUT}:`;
const SEGMENT = /^[a-z0-9][a-z0-9_-]{0,39}$/;
const BACKUP_MARK = '~';
const METHODS = ['load', 'save', 'remove', 'list', 'raw', 'status', 'onModeChange'];

/** Construye `aprende:v1:<perfil>:<competencia>:<dominio>` validando cada parte. */
export function storageKey({ profile, competence, domain }) {
  const parts = { profile, competence, domain };
  for (const [name, value] of Object.entries(parts)) {
    if (typeof value !== 'string' || !SEGMENT.test(value)) {
      throw new TypeError(
        `storageKey: «${name}» debe ser minúsculas, números, guion o guion bajo (máx. 40); llegó ${JSON.stringify(value)}.`,
      );
    }
  }
  return `${PREFIX}${profile}:${competence}:${domain}`;
}

function failureReason(error) {
  return error?.name === 'QuotaExceededError' || error?.code === 22 ? 'cuota-llena' : 'no-disponible';
}

class DocumentStorage {
  #backend;
  #shadow = new Map(); // claves cuyo último valor no se pudo guardar de forma duradera
  #protected = new Set(); // claves con datos de una versión más nueva que la app
  #listeners = new Set();
  #mode;
  #reason;

  constructor(backend) {
    this.#backend = backend;
    this.#mode = backend ? 'persistent' : 'memory';
    this.#reason = backend ? null : 'no-disponible';
    bindMethods(this, METHODS);
  }

  #refreshMode(failure) {
    const next = !this.#backend || this.#shadow.size > 0 ? 'memory' : 'persistent';
    this.#reason = next === 'persistent' ? null : (failure ?? this.#reason ?? 'no-disponible');
    if (next === this.#mode) return;
    this.#mode = next;
    const status = this.status();
    for (const fn of [...this.#listeners]) fn(status);
  }

  #readRaw(key) {
    if (this.#shadow.has(key)) return this.#shadow.get(key);
    if (!this.#backend) return null;
    try {
      return this.#backend.getItem(key);
    } catch {
      return null;
    }
  }

  #writeRaw(key, raw) {
    if (!this.#backend) {
      this.#shadow.set(key, raw);
      return { persisted: false, reason: 'no-disponible' };
    }
    try {
      this.#backend.setItem(key, raw);
      this.#shadow.delete(key);
      this.#refreshMode();
      return { persisted: true };
    } catch (error) {
      const reason = failureReason(error);
      this.#shadow.set(key, raw);
      this.#refreshMode(reason);
      return { persisted: false, reason };
    }
  }

  #quarantine(key, raw, why) {
    const backupKey = `${key}${BACKUP_MARK}corrupt`;
    this.#writeRaw(backupKey, raw);
    return { status: 'corrupt', value: null, reason: why, backupKey };
  }

  /** Verifica el documento y arma el resultado de `load`; si no es válido, lo aparta. */
  #accept(key, raw, doc, schema, status) {
    const problems = validationProblems(doc, schema);
    if (problems.length > 0) return this.#quarantine(key, raw, `invalido: ${problems.join('; ')}`);
    return { status, value: doc };
  }

  #migrate(key, raw, doc, schema) {
    const { doc: upgraded, failure } = runMigrations(doc, schema);
    if (failure) return this.#quarantine(key, raw, failure);
    const result = this.#accept(key, raw, upgraded, schema, 'migrated');
    if (result.status !== 'migrated') return result;
    this.#writeRaw(`${key}${BACKUP_MARK}pre-v${doc.v}`, raw); // copia de lo anterior
    this.#writeRaw(key, JSON.stringify(upgraded));
    return { ...result, fromVersion: doc.v };
  }

  /**
   * Lee y, si hace falta, migra. Devuelve siempre un objeto con `status`:
   *  'empty' | 'ok' | 'migrated' (trae `fromVersion`) | 'corrupt' (trae `reason` y `backupKey`)
   *  | 'newer' (trae `foundVersion`). `value` es el documento o null.
   */
  load(key, schema) {
    assertSchema(schema);
    const raw = this.#readRaw(key);
    if (raw === null) return { status: 'empty', value: null };
    let doc;
    try {
      doc = JSON.parse(raw);
    } catch {
      return this.#quarantine(key, raw, 'json-invalido');
    }
    if (!isVersionedDoc(doc)) return this.#quarantine(key, raw, 'sin-version');
    if (doc.v > schema.version) {
      this.#protected.add(key);
      return { status: 'newer', value: null, foundVersion: doc.v };
    }
    if (doc.v < schema.version) return this.#migrate(key, raw, doc, schema);
    return this.#accept(key, raw, doc, schema, 'ok');
  }

  /**
   * Guarda un documento `{ v, ... }`. Devuelve `{ ok, persisted, reason? }`.
   * Si falla el guardado duradero, el valor queda en memoria y `persisted` es false.
   */
  save(key, doc, { force = false } = {}) {
    if (!isVersionedDoc(doc)) {
      throw new TypeError('storage.save necesita un objeto simple con `v` (versión entera ≥ 1).');
    }
    if (this.#protected.has(key) && !force) {
      return { ok: false, persisted: false, reason: 'datos-mas-nuevos' };
    }
    const outcome = this.#writeRaw(key, JSON.stringify(doc));
    if (force) this.#protected.delete(key);
    return { ok: true, ...outcome };
  }

  remove(key) {
    this.#shadow.delete(key);
    this.#protected.delete(key);
    try {
      this.#backend?.removeItem(key);
    } catch {
      // Si no se puede borrar, no hay nada más que hacer.
    }
    this.#refreshMode();
  }

  /** Claves principales que empiezan por `prefix` (sin copias de respaldo), ordenadas. */
  list(prefix = PREFIX) {
    const stored = this.#backend ? backendKeys(this.#backend) : [];
    const all = new Set([...stored, ...this.#shadow.keys()]);
    return [...all].filter((key) => key.startsWith(prefix) && !key.includes(BACKUP_MARK)).sort();
  }

  /** Texto crudo guardado en la clave (también sirve para leer copias de respaldo). */
  raw(key) {
    return this.#readRaw(key);
  }

  /** `{ mode: 'persistent' | 'memory', reason }`; `reason` explica por qué estamos en memoria. */
  status() {
    return { mode: this.#mode, reason: this.#reason };
  }

  /** Avisa cuando el modo cambia (p. ej. se llenó la cuota). Devuelve la función para cancelar. */
  onModeChange(fn) {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }
}

/** @param {{backend?: object|null}} [options] `backend: null` fuerza memoria temporal. */
export function createStorage({ backend = detectBackend() } = {}) {
  return new DocumentStorage(backend);
}

export { createMemoryBackend };
