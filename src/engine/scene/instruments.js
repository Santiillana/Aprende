// Instrumentos: { id, render(estado), reset() }.
import { el } from '../screens/base.js';

function panel(host, id, draw) {
  const node = host.appendChild(el('div', `scene__panel scene__panel--${id}`));
  return { id, render: (state) => draw(node, state), reset: () => node.replaceChildren() };
}

export const narration = (host) => {
  const it = panel(host, 'narration', (node, s) => { node.textContent = s.narration; });
  host.lastChild.setAttribute('aria-live', 'polite');
  return it;
};

export const memory = (host) => panel(host, 'memory', (node, s) => {
  node.replaceChildren(...Object.entries(s.memory).map(([name, value]) =>
    el('span', 'chip tone-variable', `${name} = ${value}`)));
});

export const consoleView = (host) => panel(host, 'console', (node, s) => {
  node.textContent = s.output.join('\n');
});

// Pone en cada casillero el valor de la variable que lleva su nombre en "label".
export const stageValues = (stage) => ({
  id: 'stage',
  render(state) {
    for (const actor of stage.all()) {
      if (actor.type === 'casillero') actor.value.textContent = String(state.memory[actor.label] ?? '');
    }
  },
  reset: () => stage.reset(),
});
