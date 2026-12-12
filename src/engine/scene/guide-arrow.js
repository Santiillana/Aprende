import { svg } from './actors.js';

// Flecha que señala un actor desde abajo (donde va la narración).
export function pointAt(stage, actor) {
  stage.arrow?.remove();
  const { x, y } = actor.home;
  const tip = `${x * 80 + 35} ${y * 60 + 56}`;
  stage.arrow = svg('path', { d: `M ${tip} l -8 14 h 5 v 16 h 6 v -16 h 5 z`, class: 'scene__arrow' });
  stage.svg.append(stage.arrow);
}
