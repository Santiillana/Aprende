// Router por hash: `#/mapa`, `#/leccion/<id>?pantalla=3`.
// No conoce lecciones ni juego: la app registra sus rutas con `define(nombre, patrón)`.
// Un hash que no coincide con ninguna ruta se entrega como `{ notFound: true }`;
// qué hacer en ese caso (normalmente ir al mapa) lo decide quien consume el router.

import { isDevelopment } from './dev.js';
import { bindMethods, callAll, defaultOnError } from './safe.js';

const METHODS = ['define', 'resolve', 'current', 'href', 'go', 'start', 'stop', 'onChange'];
const PARAM_NAME = /^[A-Za-z][A-Za-z0-9]*$/;

/** Separa '#/ruta/x?a=1' en { path: '/ruta/x', search: 'a=1' } y normaliza barras. */
function splitLocation(input) {
  const text = String(input ?? '').trim().replace(/^#/, '');
  const cut = text.indexOf('?');
  const search = cut === -1 ? '' : text.slice(cut + 1);
  let path = cut === -1 ? text : text.slice(0, cut);
  if (!path.startsWith('/')) path = `/${path}`;
  path = path.replace(/\/+$/, '') || '/';
  return { path, search };
}

const toHash = ({ path, search }) => `#${path}${search ? `?${search}` : ''}`;
const pathSegments = (path) => (path === '/' ? [] : path.slice(1).split('/'));

function compileSegment(text, pattern, seen) {
  if (text === '') throw new TypeError(`Patrón «${pattern}» inválido: tiene segmentos vacíos.`);
  if (!text.startsWith(':')) return { literal: text };
  const param = text.slice(1);
  if (!PARAM_NAME.test(param) || seen.has(param)) {
    throw new TypeError(`Patrón «${pattern}» inválido: parámetro «${text}» mal escrito o repetido.`);
  }
  seen.add(param);
  return { param };
}

function compile(name, pattern) {
  if (typeof name !== 'string' || name === '') throw new TypeError('router.define necesita un nombre de ruta.');
  if (typeof pattern !== 'string' || !pattern.startsWith('/')) {
    throw new TypeError(`Patrón «${pattern}» inválido: debe empezar por «/», por ejemplo '/leccion/:id'.`);
  }
  const seen = new Set();
  const segments = pathSegments(pattern).map((text) => compileSegment(text, pattern, seen));
  return { name, pattern, segments };
}

/** Devuelve los parámetros si la ruta coincide con la ruta, o null. */
function matchRoute(route, segments) {
  if (route.segments.length !== segments.length) return null;
  const params = [];
  for (let i = 0; i < segments.length; i += 1) {
    const expected = route.segments[i];
    if (expected.literal !== undefined) {
      if (expected.literal !== segments[i]) return null;
    } else {
      try {
        params.push([expected.param, decodeURIComponent(segments[i])]);
      } catch {
        return null; // %xx mal formado: tratamos la ruta como inexistente
      }
    }
  }
  return Object.fromEntries(params);
}

class Router {
  #win;
  #strict;
  #onError;
  #routes = new Map();
  #listeners = new Set();
  #started = false;
  #lastHash = null;
  #onHashChange = () => this.#sync();

  constructor(win, { strict, onError }) {
    this.#win = win;
    this.#strict = strict;
    this.#onError = onError;
    bindMethods(this, METHODS);
  }

  /** Registra una ruta. Gana la primera que coincida, así que define las fijas antes que las con parámetros. */
  define(name, pattern) {
    if (this.#routes.has(name)) throw new Error(`La ruta «${name}» ya está definida.`);
    this.#routes.set(name, compile(name, pattern));
    return this;
  }

  /** Convierte un hash o ruta en `{ name, path, params, query, hash, notFound }` sin navegar. */
  resolve(location) {
    const parts = splitLocation(location);
    const segments = pathSegments(parts.path);
    const base = { path: parts.path, query: Object.fromEntries(new URLSearchParams(parts.search)), hash: toHash(parts) };
    for (const route of this.#routes.values()) {
      const params = matchRoute(route, segments);
      if (params) return { ...base, name: route.name, params, notFound: false };
    }
    return { ...base, name: null, params: {}, notFound: true };
  }

  /** La ruta actual según el hash de la barra de direcciones. */
  current() {
    return this.resolve(this.#win.location.hash);
  }

  /** Construye el hash de una ruta con nombre: href('lesson', { id: 'pseint.l02.variables' }). */
  href(name, params = {}, query = {}) {
    const route = this.#routes.get(name);
    if (!route) throw new Error(`No existe la ruta «${name}». Defínela con router.define.`);
    const parts = route.segments.map((segment) => {
      if (segment.literal !== undefined) return segment.literal;
      const value = params[segment.param];
      if (value === undefined || value === null || String(value) === '') {
        throw new TypeError(`href('${name}') necesita el parámetro «${segment.param}».`);
      }
      return encodeURIComponent(String(value));
    });
    return toHash({ path: `/${parts.join('/')}`, search: new URLSearchParams(query).toString() });
  }

  /** Navega a una ruta ('/mapa' o '#/mapa'). Con `replace` no deja entrada en el historial. */
  go(target, { replace = false } = {}) {
    const hash = toHash(splitLocation(target));
    if (replace) {
      this.#win.history.replaceState(null, '', hash); // replaceState no dispara hashchange
      this.#sync();
    } else if (this.#win.location.hash !== hash) {
      this.#win.location.hash = hash; // el evento hashchange avisa a los oyentes
    }
  }

  /** Empieza a escuchar el hash y avisa de inmediato la ruta inicial. */
  start() {
    if (!this.#started) {
      this.#started = true;
      this.#win.addEventListener('hashchange', this.#onHashChange);
      this.#sync();
    }
    return this.current();
  }

  stop() {
    if (!this.#started) return;
    this.#started = false;
    this.#lastHash = null;
    this.#win.removeEventListener('hashchange', this.#onHashChange);
  }

  /** Oyente `fn(ruta)` que se llama en cada cambio de ruta. Devuelve la función para cancelar. */
  onChange(fn) {
    if (typeof fn !== 'function') throw new TypeError('router.onChange necesita una función.');
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  #sync() {
    if (!this.#started) return;
    const route = this.current();
    if (route.hash === this.#lastHash) return; // mismo destino: no se repite el aviso
    this.#lastHash = route.hash;
    const calls = [...this.#listeners].map((fn) => () => fn(route));
    callAll(calls, { strict: this.#strict, onError: this.#onError });
  }
}

/** @param {{win?: object, strict?: boolean, onError?: Function}} [options] `win` permite inyectar una ventana falsa en pruebas. */
export function createRouter({ win = globalThis, strict = isDevelopment(), onError = defaultOnError } = {}) {
  return new Router(win, { strict, onError });
}
