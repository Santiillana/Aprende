// Utilidades puras del store: validar que el estado sea JSON, congelarlo y leer o
// escribir por ruta compartiendo la estructura que no cambia (así `select` y `watch`
// pueden comparar con Object.is sin falsas alarmas).
// Las rutas son ARREGLOS de claves porque los ids de lección llevan puntos
// (['lessons', 'pseint.l02.variables']), y un texto con puntos sería ambiguo.

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_DEPTH = 32;
const validated = new WeakSet(); // contenedores que ya revisamos y congelamos nosotros

export function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function describe(value) {
  if (value === undefined) return 'undefined';
  if (typeof value === 'function') return 'una función';
  if (typeof value === 'symbol') return 'un símbolo';
  if (typeof value === 'bigint') return 'un BigInt';
  if (typeof value === 'number') return `el número ${value}`;
  const name = value?.constructor?.name;
  return name ? `un objeto ${name}` : 'un valor no válido';
}

function checkKey(key, where) {
  if (FORBIDDEN_KEYS.has(key)) {
    throw new TypeError(`${where}: la clave «${key}» está prohibida en el estado.`);
  }
}

function freezeContainer(value, where, depth) {
  if (validated.has(value)) return value;
  if (depth > MAX_DEPTH) throw new TypeError(`${where}: el estado es demasiado profundo (¿tiene ciclos?).`);
  if (Array.isArray(value)) {
    value.forEach((item, i) => freezeValue(item, `${where}[${i}]`, depth + 1));
  } else {
    for (const [key, item] of Object.entries(value)) {
      checkKey(key, where);
      freezeValue(item, `${where}.${key}`, depth + 1);
    }
  }
  validated.add(value);
  return Object.freeze(value);
}

function freezeValue(value, where, depth) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (Array.isArray(value) || isPlainObject(value)) return freezeContainer(value, where, depth);
  throw new TypeError(
    `${where}: el estado solo admite JSON (texto, número finito, booleano, null, arreglos y objetos simples). ` +
      `Llegó ${describe(value)}. Para borrar una clave usa store.remove(ruta).`,
  );
}

/** Valida que `value` sea JSON puro y lo congela en profundidad. Devuelve el mismo valor. */
export function freezeJson(value, where = 'valor') {
  return freezeValue(value, where, 0);
}

function seal(container) {
  validated.add(container);
  return Object.freeze(container);
}

/** Acepta 'clave' o ['clave', 'subclave'] y devuelve siempre un arreglo validado. */
export function toPath(path) {
  const keys = typeof path === 'string' ? [path] : path;
  if (!Array.isArray(keys) || keys.length === 0) {
    throw new TypeError(
      'La ruta del store debe ser un texto o un arreglo de textos no vacío, ' +
        'por ejemplo ["lessons", "pseint.l02.variables"].',
    );
  }
  for (const key of keys) {
    if (typeof key !== 'string' || key === '') {
      throw new TypeError(`La ruta del store solo admite textos no vacíos; llegó ${describe(key)}.`);
    }
    checkKey(key, `Ruta ${JSON.stringify(keys)}`);
  }
  return keys;
}

/** Lee el valor en la ruta, o undefined si no existe. */
export function getIn(root, keys) {
  let current = root;
  for (const key of keys) {
    if (current === null || typeof current !== 'object' || !Object.hasOwn(current, key)) return undefined;
    current = current[key];
  }
  return current;
}

/** Devuelve una raíz nueva con `value` en la ruta (o la misma raíz si no cambia nada). */
export function setIn(root, keys, value) {
  const [head, ...rest] = keys;
  const exists = Object.hasOwn(root, head);
  let next = value;
  if (rest.length > 0) {
    const child = exists ? root[head] : {};
    if (!isPlainObject(child)) {
      throw new TypeError(`No se puede escribir en ${JSON.stringify(keys)}: «${head}» no es un objeto.`);
    }
    next = setIn(child, rest, value);
  }
  if (exists && Object.is(root[head], next)) return root;
  return seal({ ...root, [head]: next });
}

/** Devuelve una raíz nueva sin la clave de la ruta (o la misma raíz si no existía). */
export function removeIn(root, keys) {
  const [head, ...rest] = keys;
  if (!Object.hasOwn(root, head)) return root;
  if (rest.length === 0) {
    const { [head]: _removed, ...others } = root;
    return seal(others);
  }
  const child = root[head];
  if (!isPlainObject(child)) return root;
  const nextChild = removeIn(child, rest);
  return nextChild === child ? root : seal({ ...root, [head]: nextChild });
}
