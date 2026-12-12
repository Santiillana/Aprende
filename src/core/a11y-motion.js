// Preferencia de movimiento: combina la del sistema (prefers-reduced-motion) con la que
// elija el aprendiz en Ajustes ('system' | 'reduce' | 'full') y la publica en <html>.
//
// ATENCIÓN: el atributo `data-motion` ('reduced' | 'full') es el contrato con los estilos
// (M01/M05). Si tus estilos usan otro mecanismo, cambia solo esta constante.

export const MOTION_ATTRIBUTE = 'data-motion';
const QUERY = '(prefers-reduced-motion: reduce)';
const VALID = new Set(['system', 'reduce', 'full']);

export class MotionPreference {
  #doc;
  #query;
  #preference = 'system';
  #listeners = new Set();

  constructor(doc, win) {
    this.#doc = doc;
    this.#query = win?.matchMedia?.(QUERY) ?? null;
    this.#listenToSystem();
    this.#apply();
  }

  #listenToSystem() {
    const onSystemChange = () => {
      if (this.#preference === 'system') this.#changed();
    };
    if (this.#query?.addEventListener) this.#query.addEventListener('change', onSystemChange);
    else this.#query?.addListener?.(onSystemChange); // Safari antiguo
  }

  /** true si hay que reducir el movimiento (animaciones mínimas o ninguna). */
  reduced() {
    if (this.#preference === 'reduce') return true;
    if (this.#preference === 'full') return false;
    return Boolean(this.#query?.matches);
  }

  get preference() {
    return this.#preference;
  }

  set(value) {
    if (!VALID.has(value)) {
      throw new TypeError(`Preferencia de movimiento inválida «${String(value)}». Usa 'system', 'reduce' o 'full'.`);
    }
    if (value === this.#preference) return;
    this.#preference = value;
    this.#changed();
  }

  onChange(fn) {
    if (typeof fn !== 'function') throw new TypeError('onMotionChange necesita una función.');
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  #changed() {
    this.#apply();
    const reduced = this.reduced();
    for (const fn of [...this.#listeners]) fn(reduced);
  }

  #apply() {
    this.#doc?.documentElement?.setAttribute(MOTION_ATTRIBUTE, this.reduced() ? 'reduced' : 'full');
  }
}
