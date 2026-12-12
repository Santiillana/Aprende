// Arma el marco fijo de la lección: progreso, título, escenario y botones.
import { el } from './screens/base.js';

function button(label, className, onClick) {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

export function createView(host, lesson, { onBack, onNext }) {
  const root = el('section', 'lesson stack');
  const bar = el('div', 'lesson__bar');
  bar.setAttribute('role', 'img');
  const segments = lesson.screens.map(() => bar.appendChild(el('span', 'lesson__segment')));
  const title = el('h1', 'lesson__title');
  const stage = el('div');
  const back = button('Atrás', 'btn btn--ghost btn--large', onBack);
  const next = button('Siguiente', 'btn btn--primary btn--large', onNext);
  const nav = el('nav', 'cluster lesson__nav');
  nav.append(back, next);
  root.append(el('p', 'muted', lesson.title), bar, title, stage, nav);
  host.replaceChildren(root);

  function update(screen, position, isLast) {
    segments.forEach((s, i) => s.classList.toggle('is-done', i <= position.screen));
    bar.setAttribute('aria-label', `Pantalla ${position.screen + 1} de ${segments.length}`);
    title.textContent = screen.title;
    back.disabled = position.screen === 0 && position.step === 0;
    next.textContent = isLast ? 'Terminar' : 'Siguiente';
  }

  return { stage, title, update, remove: () => root.remove() };
}
