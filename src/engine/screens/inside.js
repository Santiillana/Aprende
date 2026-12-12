// Panel «Ver por dentro»: el conductor recorre el trace con memoria, consola y narración.
import { loadTrace } from '../content-loader.js';
import { createConductor } from '../scene/conductor.js';
import { createControls } from '../scene/controls.js';
import { consoleView, memory, narration } from '../scene/instruments.js';
import { el } from './base.js';

export function inside(root, traceId, gameId = 'pseint') {
  const details = root.appendChild(el('details', 'panel'));
  details.append(el('summary', '', 'Ver por dentro'));
  const host = details.appendChild(el('div', 'panel__content stack'));
  const conductor = createConductor();
  loadTrace(gameId, traceId)
    .then((trace) => {
      for (const make of [narration, memory, consoleView]) conductor.attach(make(host));
      createControls(host, conductor);
      conductor.load(trace);
    })
    .catch((error) => host.append(el('p', 'notice notice--warn', error.message)));
  return () => conductor.destroy();
}
