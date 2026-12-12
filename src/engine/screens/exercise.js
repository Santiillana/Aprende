import { createRenderer, el } from './base.js';

// Los ejercicios los construye M10: aquí solo se reserva el sitio.
export default () => createRenderer((root, screen) => {
  root.append(el('p', 'notice notice--warn', `Ejercicio ${screen.exerciseId}: llega con el módulo M10.`));
});
