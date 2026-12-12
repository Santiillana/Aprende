import { RECIPES } from '../scene/recipes.js';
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
  let cleanup = null;
  return {
    render(screen, ctx) {
      this.destroy();
      root = el('article', 'card stack');
      cleanup = body?.(root, screen, ctx) ?? null;
      const step = screen.steps?.[ctx.step];
      if (step) {
        const text = el('p', 'lesson__text', step.text);
        text.setAttribute('aria-live', 'polite');
        root.append(text);
      }
      ctx.el.append(root);
    },
    destroy() {
      cleanup?.();
      cleanup = null;
      root?.remove();
      root = null;
    },
  };
}

// Dibuja la escena y señala el actor del sub-paso; si falla, queda el texto alternativo.
export function sceneHolder(root, screen, ctx) {
  if (!screen.scene) return undefined;
  const holder = root.appendChild(el('div'));
  const focus = screen.steps?.[ctx?.step]?.focus;
  Stage.mount(holder, screen.scene)
    .then((stage) => focus && RECIPES.focusArrow(stage, { target: focus }))
    .catch(() => holder.append(el('p', 'notice', `Escena: ${screen.alt}`)));
  return undefined;
}
