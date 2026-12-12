// Store: estado observable, pequeño y solo JSON (se guarda tal cual en localStorage).
// Todo lo que entra se valida y se congela: nadie puede modificar el estado por fuera.
// Rutas = arreglos de claves (ver state-utils.js).

import { isDevelopment } from './dev.js';
import { bindMethods, callAll, createDepthGuard, defaultOnError } from './safe.js';
import { freezeJson, getIn, isPlainObject, removeIn, setIn, toPath } from './state-utils.js';

const MAX_NESTED_UPDATES = 50;
const METHODS = ['get', 'select', 'set', 'remove', 'update', 'replace', 'watch', 'watcherCount'];

function assertFunction(value, method, what) {
  if (typeof value !== 'function') throw new TypeError(`${method} necesita una función en ${what}.`);
}

class Store {
  #state;
  #strict;
  #onError;
  #watchers = new Set();
  #guard = createDepthGuard(MAX_NESTED_UPDATES, 'store.update');

  constructor(initial, { strict, onError }) {
    if (!isPlainObject(initial)) throw new TypeError('El estado inicial del store debe ser un objeto simple.');
    this.#state = freezeJson(initial, 'estado inicial');
    this.#strict = strict;
    this.#onError = onError;
    bindMethods(this, METHODS);
  }

  #notify() {
    const calls = [...this.#watchers].map((watcher) => () => {
      if (!this.#watchers.has(watcher)) return; // se canceló mientras se notificaba
      const value = watcher.selector(this.#state);
      if (watcher.equals(watcher.last, value)) return;
      const previous = watcher.last;
      watcher.last = value;
      watcher.listener(value, previous);
    });
    callAll(calls, { strict: this.#strict, onError: this.#onError });
  }

  /** Cambia el estado y avisa a los observadores solo si algo cambió de verdad. */
  #commit(next) {
    if (next === this.#state) return false;
    this.#state = next;
    this.#guard(() => this.#notify());
    return true;
  }

  /** Lee un valor por ruta; sin argumentos devuelve el estado completo. */
  get(...args) {
    return args.length === 0 ? this.#state : getIn(this.#state, toPath(args[0]));
  }

  /** Aplica `selector(estado)` y devuelve el resultado en este instante. */
  select(selector) {
    assertFunction(selector, 'store.select', 'el selector');
    return selector(this.#state);
  }

  /** Escribe `value` en la ruta (crea los objetos intermedios que falten). */
  set(path, value) {
    const keys = toPath(path);
    const frozen = freezeJson(value, keys.join(' › '));
    return this.#commit(setIn(this.#state, keys, frozen));
  }

  /** Quita la clave de la ruta. Si no existe, no hace nada. */
  remove(path) {
    return this.#commit(removeIn(this.#state, toPath(path)));
  }

  /**
   * Mezcla por claves de primer nivel. Recibe un objeto o una función `(estado) => objeto`.
   * Cada clave reemplaza su rebanada completa. Es una sola notificación por llamada.
   */
  update(change) {
    const patch = typeof change === 'function' ? change(this.#state) : change;
    if (!isPlainObject(patch)) {
      throw new TypeError('store.update necesita un objeto (o una función que devuelva un objeto).');
    }
    let next = this.#state;
    for (const [key, value] of Object.entries(patch)) {
      next = setIn(next, toPath(key), freezeJson(value, key));
    }
    return this.#commit(next);
  }

  /** Reemplaza todo el estado (cambio de perfil, importar un avance). */
  replace(nextState) {
    if (!isPlainObject(nextState)) throw new TypeError('store.replace necesita un objeto simple.');
    return this.#commit(freezeJson(nextState, 'estado nuevo'));
  }

  /**
   * Observa el valor que devuelve `selector`. Llama `listener(nuevo, anterior)` solo cuando
   * ese valor cambia (según `equals`, por defecto Object.is). Devuelve la función para cancelar.
   */
  watch(selector, listener, { equals = Object.is, immediate = false } = {}) {
    assertFunction(selector, 'store.watch', 'el selector');
    assertFunction(listener, 'store.watch', 'el oyente');
    const watcher = { selector, listener, equals, last: selector(this.#state) };
    this.#watchers.add(watcher);
    if (immediate) listener(watcher.last, undefined);
    return () => this.#watchers.delete(watcher);
  }

  watcherCount() {
    return this.#watchers.size;
  }
}

/**
 * @param {object} [initial] estado inicial (objeto simple, solo JSON).
 * @param {object} [options]
 * @param {boolean} [options.strict] si un oyente falla: true = relanza el error, false = lo reporta.
 * @param {(error: unknown) => void} [options.onError]
 */
export function createStore(initial = {}, { strict = isDevelopment(), onError = defaultOnError } = {}) {
  return new Store(initial, { strict, onError });
}
