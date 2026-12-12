// Catálogo visual: las 15 recetas y el trace de prueba.
import { el } from '../screens/base.js';
import { createConductor } from './conductor.js';
import { createControls } from './controls.js';
import { consoleView, memory, narration, stageValues } from './instruments.js';
import { RECIPES } from './recipes.js';
import { createStage } from './stage.js';

const actor = (id, type, x, y, label) => ({ id, type, x, y, label });
const demo = { id: 'catalogo', alt: 'Actores de prueba.', actors: [
  actor('a', 'casillero', 0, 1, 'precio'), actor('b', 'casillero', 2, 1, 'total'),
  actor('v', 'vector', 0, 3), actor('p', 'companero', 4, 1, 'Pip'),
] };
const params = {
  moveTo: { target: 'p', x: 4, y: 2 }, swap: { target: 'a', other: 'b' }, branch: { target: 'a', other: 'b' },
  walkFlow: { target: 'p', other: 'b' }, fillCell: { target: 'v', index: 0, value: 7 },
};

const catalog = document.querySelector('#recetas');
const stage = createStage(catalog, demo);
const buttons = catalog.appendChild(el('div', 'cluster'));
for (const [name, run] of Object.entries(RECIPES)) {
  const button = buttons.appendChild(el('button', 'btn', name));
  button.addEventListener('click', () => {
    stage.reset();
    stage.arrow = null;
    run(stage, { target: 'a', value: 3500, turn: 2, ok: true, text: '¿Qué?', ...params[name] });
  });
}

const load = async (file) => (await fetch(`content/games/pseint/${file}`)).json();
const host = document.querySelector('#trace');
const conductor = createConductor();
const scene = createStage(host, await load('scenes/bodega-casillero-vacio.json'));
scene.all().find((a) => a.id === 'casillero1').label = 'precio';
for (const instrument of [stageValues(scene), narration(host), memory(host), consoleView(host)]) {
  conductor.attach(instrument);
}
createControls(host, conductor);
conductor.load(await load('traces/pseint.l02.demo.json'));
