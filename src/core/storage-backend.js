// Almacenes para storage.js: localStorage (si se puede usar) y una memoria temporal con
// la misma interfaz mínima (getItem, setItem, removeItem, key, length).

/** Memoria temporal: se pierde al cerrar la pestaña. */
export function createMemoryBackend() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      data.set(key, String(value));
    },
    removeItem: (key) => {
      data.delete(key);
    },
    key: (index) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  };
}

/**
 * Devuelve localStorage si se puede leer, o null si el navegador lo bloquea
 * (modo privado antiguo, cookies desactivadas, SecurityError al acceder).
 * No se prueba la escritura aquí: si luego falla (cuota llena), storage.js lo maneja.
 */
export function detectBackend(win = globalThis) {
  try {
    const store = win.localStorage;
    if (!store) return null;
    store.getItem('aprende:probe');
    return store;
  } catch {
    return null;
  }
}

/** Todas las claves de un almacén (lee `length` y `key(i)`, nunca lanza). */
export function backendKeys(backend) {
  const keys = [];
  try {
    for (let i = 0; i < backend.length; i += 1) {
      const key = backend.key(i);
      if (key !== null) keys.push(key);
    }
  } catch {
    // Si el almacén falla a mitad de la lectura, devolvemos lo que alcanzamos a leer.
  }
  return keys;
}
