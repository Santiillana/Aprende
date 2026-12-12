// Accesibilidad transversal: anuncios aria-live, gestión del foco y preferencia de movimiento.
// Sin documento (Node) todo es seguro: announce devuelve false y moveFocus devuelve false.

import { LiveRegions } from './a11y-live.js';
import { MotionPreference } from './a11y-motion.js';
import { bindMethods } from './safe.js';

const METHODS = [
  'announce',
  'moveFocus',
  'saveFocus',
  'prefersReducedMotion',
  'setMotionPreference',
  'motionPreference',
  'onMotionChange',
];

class A11y {
  #doc;
  #live;
  #motion;

  constructor(doc, win) {
    this.#doc = doc;
    const timers = {
      set: (fn, ms) => win?.setTimeout?.(fn, ms),
      clear: (id) => win?.clearTimeout?.(id),
    };
    this.#live = new LiveRegions(doc, timers);
    this.#motion = new MotionPreference(doc, win);
    bindMethods(this, METHODS);
  }

  /** Anuncia un mensaje a lectores de pantalla. `{ assertive: true }` solo para errores. */
  announce(message, options) {
    return this.#live.announce(message, options);
  }

  /**
   * Mueve el foco a un elemento (o selector CSS), p. ej. al título de la pantalla nueva.
   * Si el elemento no es enfocable de por sí, se le pone tabindex="-1" mientras lo tenga.
   * @returns {boolean} false si no se encontró el elemento.
   */
  moveFocus(target, { preventScroll = false } = {}) {
    const el = typeof target === 'string' ? this.#doc?.querySelector(target) : target;
    if (!el || typeof el.focus !== 'function') return false;
    if (!el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '-1');
      el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
    }
    el.focus({ preventScroll });
    return true;
  }

  /**
   * Recuerda quién tiene el foco ahora y devuelve la función que se lo devuelve
   * (al cerrar un modal, por ejemplo). La función devuelve false si ya no se puede.
   */
  saveFocus() {
    const remembered = this.#doc?.activeElement ?? null;
    return () => {
      const usable = remembered && remembered !== this.#doc.body && remembered.isConnected !== false;
      if (!usable || typeof remembered.focus !== 'function') return false;
      remembered.focus();
      return true;
    };
  }

  /** true si hay que reducir el movimiento (sistema o elección del aprendiz). */
  prefersReducedMotion() {
    return this.#motion.reduced();
  }

  /** 'system' | 'reduce' | 'full' */
  setMotionPreference(value) {
    this.#motion.set(value);
  }

  motionPreference() {
    return this.#motion.preference;
  }

  /** `fn(reducido: boolean)` cuando cambia el efecto final. Devuelve la función para cancelar. */
  onMotionChange(fn) {
    return this.#motion.onChange(fn);
  }
}

/** @param {{doc?: Document, win?: Window}} [options] se pueden inyectar en pruebas. */
export function createA11y({ doc = globalThis.document, win = globalThis } = {}) {
  return new A11y(doc, win);
}
