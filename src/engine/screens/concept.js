import { createRenderer, el, sceneHolder } from './base.js';

export default () => createRenderer((root, screen) => {
  sceneHolder(root, screen);
  for (const term of screen.newTerms) root.append(el('span', 'chip tone-variable', `Palabra nueva: ${term}`));
});
