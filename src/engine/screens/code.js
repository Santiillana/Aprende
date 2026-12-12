import { createRenderer, el, sceneHolder } from './base.js';
import { inside } from './inside.js';

export default () => createRenderer((root, screen, ctx) => {
  sceneHolder(root, screen, ctx);
  if (screen.code) root.append(el('pre', 'lesson__code', screen.code.join('\n')));
  return screen.traceId ? inside(root, screen.traceId) : undefined;
});
