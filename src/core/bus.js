// Bus de eventos: el único canal por el que se hablan los módulos (regla 3 de 5.3).
// Solo acepta los eventos del catálogo (events.js).

import { isDevelopment } from './dev.js';
import { EVENT_NAMES, isKnownEvent, missingPayloadKeys } from './events.js';
import { bindMethods, callAll, createDepthGuard, defaultOnError } from './safe.js';

const MAX_NESTED_EMITS = 50;
const noop = () => {};

/** Texto seguro para mostrar un dato en un mensaje de error (aunque tenga ciclos). */
function show(data) {
  try {
    return JSON.stringify(data) ?? 'nada';
  } catch {
    return '[dato que no se puede mostrar]';
  }
}

function checkPayload(name, data) {
  const missing = missingPayloadKeys(name, data);
  if (missing.length === 0) return;
  throw new Error(
    `El evento «${name}» debe traer ${missing.map((key) => `«${key}»`).join(', ')} en su dato. ` +
      `Recibió: ${show(data)}.`,
  );
}

function assertListener(fn, method, name) {
  if (typeof fn !== 'function') {
    throw new TypeError(`bus.${method}('${String(name)}') necesita una función como segundo argumento.`);
  }
}

class Bus {
  #strict;
  #onError;
  #warn;
  #listeners = new Map(); // nombre del evento → Set de funciones
  #warned = new Set();
  #guard = createDepthGuard(MAX_NESTED_EMITS, 'bus.emit');

  constructor({ strict, onError, warn }) {
    this.#strict = strict;
    this.#onError = onError;
    this.#warn = warn;
    bindMethods(this, ['on', 'once', 'off', 'emit', 'listenerCount', 'clear']);
  }

  /** true si el nombre es válido; si no, lanza (strict) o avisa una sola vez. */
  #accept(name, method) {
    if (isKnownEvent(name)) return true;
    const message =
      `Evento desconocido «${String(name)}» en bus.${method}. ` +
      `Los eventos válidos son: ${EVENT_NAMES.join(', ')}. ` +
      'Si es un evento nuevo, agrégalo a src/core/events.js y anótalo en docs/DECISIONS.md.';
    if (this.#strict) throw new Error(message);
    if (!this.#warned.has(name)) {
      this.#warned.add(name);
      this.#warn(message);
    }
    return false;
  }

  /** Suscribe `fn(data, name)`. Devuelve la función para cancelar la suscripción. */
  on(name, fn) {
    assertListener(fn, 'on', name);
    if (!this.#accept(name, 'on')) return noop;
    if (!this.#listeners.has(name)) this.#listeners.set(name, new Set());
    this.#listeners.get(name).add(fn); // la misma función no se suscribe dos veces al mismo evento
    return () => this.off(name, fn);
  }

  /** Como `on`, pero se cancela sola después de la primera emisión. */
  once(name, fn) {
    assertListener(fn, 'once', name);
    const wrapper = (data, eventName) => {
      this.off(name, wrapper);
      fn(data, eventName);
    };
    return this.on(name, wrapper);
  }

  off(name, fn) {
    const set = this.#listeners.get(name);
    if (!set) return;
    set.delete(fn);
    if (set.size === 0) this.#listeners.delete(name);
  }

  /** Emite el evento a sus oyentes. Devuelve cuántos oyentes lo recibieron. */
  emit(name, data) {
    if (!this.#accept(name, 'emit')) return 0;
    if (this.#strict) checkPayload(name, data);
    const set = this.#listeners.get(name);
    if (!set) return 0;

    let delivered = 0;
    const calls = [...set].map((fn) => () => {
      if (!set.has(fn)) return; // se canceló mientras se emitía
      delivered += 1;
      fn(data, name);
    });
    this.#guard(() => callAll(calls, { strict: this.#strict, onError: this.#onError }));
    return delivered;
  }

  listenerCount(name) {
    return this.#listeners.get(name)?.size ?? 0;
  }

  clear() {
    this.#listeners.clear();
  }
}

/**
 * @param {object} [options]
 * @param {boolean} [options.strict] true = los errores de contrato lanzan excepción
 *   (por defecto, solo en desarrollo). false = se avisa una vez por consola y se ignora.
 * @param {(error: unknown) => void} [options.onError] qué hacer con un oyente que falla (si no es strict).
 * @param {(message: string) => void} [options.warn] cómo avisar de un evento desconocido (si no es strict).
 */
export function createBus({
  strict = isDevelopment(),
  onError = defaultOnError,
  warn = (message) => console.warn(`[aprende] ${message}`),
} = {}) {
  return new Bus({ strict, onError, warn });
}
