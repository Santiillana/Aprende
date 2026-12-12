// Lienzo SVG de una escena.
import { loadScene } from '../content-loader.js';
import { createActor, svg } from './actors.js';

export function createStage(host, scene) {
  const canvas = svg('svg', { viewBox: '0 0 480 260', class: 'scene', role: 'img', 'aria-label': scene.alt });
  const actors = new Map();
  const stage = {
    svg: canvas,
    arrow: null,
    actor(id) {
      const found = actors.get(id);
      if (!found) throw new Error(`La escena «${scene.id}» no tiene el actor «${id}».`);
      return found;
    },
    all: () => [...actors.values()],
    reset() {
      actors.clear();
      for (const data of scene.actors) actors.set(data.id, createActor(data));
      canvas.replaceChildren(...stage.all().map((a) => a.node));
    },
    destroy: () => canvas.remove(),
  };
  stage.reset();
  host.append(canvas);
  return stage;
}

export const Stage = {
  async mount(host, sceneId, { gameId = 'pseint', load = loadScene } = {}) {
    return createStage(host, await load(gameId, sceneId));
  },
};
