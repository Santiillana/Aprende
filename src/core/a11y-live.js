// Regiones aria-live para anunciar mensajes a lectores de pantalla.
// Se crean al primer uso y se vuelven a crear si alguien las saca del documento.

const REANNOUNCE_DELAY_MS = 60; // vaciar y volver a llenar hace que el mismo mensaje se lea otra vez
const CLEAR_AFTER_MS = 7000; // no dejamos texto viejo para quien navega con el lector

// Ocultas a la vista pero leídas por lectores de pantalla. Se aplican con el objeto `style`
// (CSSOM) y no con un atributo en el HTML, así no dependen de ninguna hoja de estilos ni de la CSP.
const VISUALLY_HIDDEN = Object.freeze({
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: '0',
  border: '0',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});

export class LiveRegions {
  #doc;
  #timers;
  #entries = {};

  /** @param {Document|undefined} doc @param {{set: Function, clear: Function}} timers */
  constructor(doc, timers) {
    this.#doc = doc;
    this.#timers = timers;
  }

  #ensure(kind) {
    const existing = this.#entries[kind];
    if (existing && existing.el.isConnected !== false) return existing;
    const body = this.#doc?.body;
    if (!body) return null; // el documento todavía no está listo
    const el = this.#doc.createElement('div');
    el.setAttribute('role', kind === 'assertive' ? 'alert' : 'status');
    el.setAttribute('aria-live', kind);
    el.setAttribute('aria-atomic', 'true');
    el.setAttribute('data-a11y-live', kind);
    Object.assign(el.style, VISUALLY_HIDDEN);
    body.appendChild(el);
    this.#entries[kind] = { el, show: null, clear: null };
    return this.#entries[kind];
  }

  /**
   * Anuncia `message` (solo texto, nunca HTML). `assertive` interrumpe: úsalo solo para errores.
   * @returns {boolean} false si no se pudo anunciar (sin documento o mensaje vacío).
   */
  announce(message, { assertive = false } = {}) {
    if (typeof message !== 'string' || message.trim() === '') return false;
    const entry = this.#ensure(assertive ? 'assertive' : 'polite');
    if (!entry) return false;
    this.#timers.clear(entry.show);
    this.#timers.clear(entry.clear);
    entry.el.textContent = '';
    entry.show = this.#timers.set(() => {
      entry.el.textContent = message;
    }, REANNOUNCE_DELAY_MS);
    entry.clear = this.#timers.set(() => {
      entry.el.textContent = '';
    }, CLEAR_AFTER_MS);
    return true;
  }
}
