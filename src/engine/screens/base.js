import { Stage } from '../scene/stage.js';

// Piezas comunes de las pantallas. El texto entra con textContent: el JSON nunca es HTML.
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Crea un renderer { render(pantalla, ctx), destroy() }. `body` agrega lo propio de cada tipo.
export function createRenderer(body) {
  let root = null;
  return {
    render(screen, ctx) {
      this.destroy();
      root = el('article', 'card stack');
      body?.(root, screen, ctx);
      const step = screen.steps?.[ctx.step];
      if (step) {
        const text = el('p', 'lesson__text', step.text);
        text.setAttribute('aria-live', 'polite');
        root.append(text);
      }
      ctx.el.append(root);
    },
    destroy() {
      root?.remove();
      root = null;
    },
  };
}

// Dibuja la escena; si no se puede cargar, queda su texto alternativo.
export function sceneHolder(root, screen) {
  if (!screen.scene) return;
  const holder = root.appendChild(el('div'));
  Stage.mount(holder, screen.scene).catch(() => holder.append(el('p', 'notice', `Escena: ${screen.alt}`)));
}
