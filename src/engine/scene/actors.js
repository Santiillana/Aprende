// Dibuja los actores en SVG. El lienzo es una cuadrícula lógica de celdas de 80 x 60.
export function svg(tag, attrs = {}, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

const box = (x, y, w, h) => svg('rect', { x, y, width: w, height: h, rx: 6, class: 'scene__box' });
const write = (x, y, text = '') => svg('text', { x, y, class: 'scene__text' }, text);

// Filas y columnas de casillas; devuelve los textos para poder llenarlos.
function cells(group, rows, cols) {
  return Array.from({ length: rows * cols }, (_, i) => {
    const x = (i % cols) * 40;
    const y = Math.floor(i / cols) * 40;
    const text = write(x + 20, y + 26);
    group.append(box(x, y, 40, 40), text);
    return text;
  });
}

const SHAPES = {
  casillero: () => [box(0, 0, 70, 50)],
  etiqueta: () => [box(5, 20, 60, 26)],
  companero: () => [svg('circle', { cx: 35, cy: 25, r: 20, class: 'scene__box' })],
  objeto: () => [box(10, 10, 50, 36)],
};

export function createActor({ id, type, x, y, label = '' }) {
  const node = svg('g', { transform: `translate(${x * 80} ${y * 60})`, 'data-id': id });
  const body = svg('g', { class: `scene__actor scene__actor--${type}` });
  node.append(body);
  let slots = [];
  if (type === 'vector') slots = cells(body, 1, 5);
  else if (type === 'matriz') slots = cells(body, 3, 3);
  else body.append(...SHAPES[type]());
  const value = write(35, type === 'etiqueta' ? 38 : 31, type === 'casillero' ? '' : label);
  if (!slots.length) body.append(value);
  return { id, type, label, node, body, value, slots, home: { x, y } };
}
