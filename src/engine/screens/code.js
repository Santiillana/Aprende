import { createRenderer, el, sceneHolder } from './base.js';

export default () => createRenderer((root, screen) => {
  sceneHolder(root, screen);
  if (screen.code) root.append(el('pre', 'lesson__code', screen.code.join('\n')));
});
