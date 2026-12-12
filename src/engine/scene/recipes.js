// Las 15 recetas (3.5). El estado final se pone de una vez; la animación solo lo adorna.
import { a11y } from '../../core/index.js';
import { svg } from './actors.js';
import { pointAt } from './guide-arrow.js';

function animate(node, frames, duration = 450) {
  if (!node.animate || a11y.prefersReducedMotion()) return Promise.resolve();
  return node.animate(frames, { duration, easing: 'ease-out' }).finished.catch(() => {});
}

const pulse = (node) => animate(node, [{ opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }]);
const enter = (node) => animate(node, [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }]);
const at = ({ x, y }) => `translate(${x * 80} ${y * 60})`;

function mark(actor, name) {
  actor.body.classList.add(name);
  return pulse(actor.body);
}

// El viejo se tacha y sale, el nuevo entra: nunca conviven al final.
async function replace(text, value) {
  if (text.textContent !== '') {
    const ghost = text.cloneNode(true);
    ghost.classList.add('scene__old');
    text.after(ghost);
    text.textContent = '';
    await animate(ghost, [{ opacity: 1 }, { opacity: 0, transform: 'translateX(30px)' }]);
    ghost.remove();
  }
  text.textContent = String(value);
  await enter(text);
}

function move(actor, to) {
  const from = actor.home;
  actor.home = { x: to.x, y: to.y };
  actor.node.setAttribute('transform', at(actor.home));
  const offset = `translate(${(from.x - to.x) * 80}px, ${(from.y - to.y) * 60}px)`;
  return animate(actor.body, [{ transform: offset }, { transform: 'none' }]);
}

function symbol(actor, text) {
  const node = svg('text', { x: 35, y: -6, class: 'scene__text' }, text);
  actor.body.append(node);
  return enter(node);
}

const on = (run) => (stage, params) => Promise.resolve(run(stage.actor(params.target), params, stage));

export const RECIPES = {
  reveal: on((a, p) => { a.node.toggleAttribute('hidden', p.visible === false); return enter(a.body); }),
  highlight: on((a) => mark(a, 'is-highlighted')),
  focusArrow: on((a, p, stage) => pointAt(stage, a)),
  setValue: on((a, p) => replace(a.value, p.value)),
  moveTo: on((a, p) => move(a, p)),
  readInput: on((a) => symbol(a, '⌨')),
  writeOutput: on((a, p) => replace(a.value, p.value)),
  compare: on((a, p) => symbol(a, p.ok ? 'Verdadero' : 'Falso')),
  branch: on((a, p, stage) => {
    stage.actor(p.other).body.classList.add('is-off');
    return mark(a, 'is-highlighted');
  }),
  loopBack: on((a, p) => symbol(a, `↺ ${p.turn}`)),
  swap: (stage, p) => {
    const first = stage.actor(p.target);
    const second = stage.actor(p.other);
    const origin = first.home;
    return Promise.all([move(first, second.home), move(second, origin)]);
  },
  walkFlow: on((a, p, stage) => move(a, stage.actor(p.other).home)),
  fillCell: on((a, p) => replace(a.slots[p.index], p.value)),
  fail: on((a, p) => {
    if (p.text) symbol(a, p.text);
    return animate(a.body, [-6, 6, -4, 0].map((x) => ({ transform: `translateX(${x}px)` })), 300);
  }),
  celebrate: on((a) => mark(a, 'is-done')),
};
