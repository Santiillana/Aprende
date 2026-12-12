import code from './code.js';
import concept from './concept.js';
import demo from './demo.js';
import exercise from './exercise.js';
import recap from './recap.js';
import story from './story.js';

const types = new Map(Object.entries({ story, concept, demo, code, exercise, recap }));

// `factory` debe devolver { render(pantalla, ctx), destroy() }.
export function registerScreenType(type, factory) {
  types.set(type, factory);
}

export function createScreen(type) {
  const factory = types.get(type);
  if (!factory) throw new Error(`No existe el tipo de pantalla «${type}».`);
  return factory();
}
