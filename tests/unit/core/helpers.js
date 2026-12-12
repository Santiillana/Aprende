// Dobles de prueba mínimos (sin dependencias): un DOM falso, una ventana falsa y almacenes que fallan.

export class FakeElement {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase();
    this.doc = doc;
    this.attributes = new Map();
    this.listeners = [];
    this.children = [];
    this.style = {};
    this.textContent = '';
    this.isConnected = false;
    this.focusCalls = [];
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  appendChild(child) {
    this.children.push(child);
    child.isConnected = true;
    return child;
  }

  addEventListener(type, fn, options = {}) {
    this.listeners.push({ type, fn, once: Boolean(options.once) });
  }

  dispatch(type) {
    for (const entry of this.listeners.filter((l) => l.type === type)) {
      if (entry.once) this.listeners.splice(this.listeners.indexOf(entry), 1);
      entry.fn({ type });
    }
  }

  focus(options) {
    const previous = this.doc.activeElement;
    if (previous && previous !== this) previous.dispatch('blur');
    this.doc.activeElement = this;
    this.focusCalls.push(options);
  }
}

export class FakeDocument {
  constructor() {
    this.all = [];
    this.body = this.createElement('body');
    this.body.isConnected = true;
    this.documentElement = this.createElement('html');
    this.activeElement = this.body;
  }

  createElement(tag) {
    const el = new FakeElement(tag, this);
    this.all.push(el);
    return el;
  }

  /** Solo entiende '#id'. */
  querySelector(selector) {
    const id = selector.startsWith('#') ? selector.slice(1) : null;
    return this.all.find((el) => id !== null && el.getAttribute('id') === id) ?? null;
  }
}

/** Ventana falsa: hash con hashchange, historial, temporizadores manuales y matchMedia. */
class FakeWindow {
  #listeners = new Map();
  #timers = new Map();
  #mediaListeners = [];
  #media;
  #hash;
  #nextId = 0;

  constructor({ hash, reducedMotion }) {
    this.#hash = hash;
    this.#media = { matches: reducedMotion };
    this.historyCalls = [];
    this.location = {
      get hash() {
        return outer.#hash;
      },
      set hash(value) {
        outer.#navigate(value);
      },
    };
    const outer = this;
    this.history = {
      replaceState: (_state, _title, url) => {
        this.#hash = url;
        this.historyCalls.push(url);
      },
    };
  }

  #navigate(value) {
    const next = value.startsWith('#') ? value : `#${value}`;
    if (next === this.#hash) return;
    this.#hash = next;
    this.dispatch('hashchange');
  }

  addEventListener(type, fn) {
    this.#listeners.set(type, [...(this.#listeners.get(type) ?? []), fn]);
  }

  removeEventListener(type, fn) {
    this.#listeners.set(type, (this.#listeners.get(type) ?? []).filter((f) => f !== fn));
  }

  dispatch(type) {
    for (const fn of [...(this.#listeners.get(type) ?? [])]) fn({ type });
  }

  listenerCount(type) {
    return (this.#listeners.get(type) ?? []).length;
  }

  setTimeout(fn, ms) {
    this.#nextId += 1;
    this.#timers.set(this.#nextId, { fn, ms });
    return this.#nextId;
  }

  clearTimeout(id) {
    this.#timers.delete(id);
  }

  /** Ejecuta los temporizadores pendientes con retraso ≤ ms. */
  advance(ms) {
    const due = [...this.#timers].filter(([, t]) => t.ms <= ms).sort((a, b) => a[1].ms - b[1].ms);
    for (const [id, t] of due) {
      this.#timers.delete(id);
      t.fn();
    }
  }

  matchMedia() {
    const media = this.#media;
    const listeners = this.#mediaListeners;
    return {
      get matches() {
        return media.matches;
      },
      addEventListener: (_type, fn) => listeners.push(fn),
    };
  }

  /** Simula que el sistema cambia la preferencia de movimiento. */
  setSystemReducedMotion(value) {
    this.#media.matches = value;
    this.#mediaListeners.forEach((fn) => fn());
  }
}

export function createFakeWindow({ hash = '', reducedMotion = false } = {}) {
  return new FakeWindow({ hash, reducedMotion });
}

/** Almacén tipo localStorage cuyos errores se pueden provocar. */
export function createFlakyBackend() {
  const data = new Map();
  const backend = {
    failWith: null, // si es un Error, setItem lo lanza
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem(key, value) {
      if (backend.failWith) throw backend.failWith;
      data.set(key, String(value));
    },
    removeItem: (key) => data.delete(key),
    key: (index) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  };
  return backend;
}

export function quotaError() {
  const error = new Error('cuota llena');
  error.name = 'QuotaExceededError';
  return error;
}
