import { el } from '../screens/base.js';

// Botones del reproductor.
export function createControls(host, conductor) {
  const bar = host.appendChild(el('div', 'cluster'));
  const add = (label, action) => {
    const button = bar.appendChild(el('button', 'btn', label));
    button.type = 'button';
    button.addEventListener('click', action);
  };
  let fast = false;
  add('Paso atrás', () => { conductor.pause(); conductor.back(); });
  add('Reproducir o pausar', () => (conductor.playing() ? conductor.pause() : conductor.play()));
  add('Paso adelante', () => { conductor.pause(); conductor.step(); });
  add('Saltar al inicio', () => { conductor.pause(); conductor.seek(0); });
  add('Cambiar velocidad', () => { fast = !fast; conductor.setSpeed(fast ? 2 : 1); });
  return bar;
}
