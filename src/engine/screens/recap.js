import { createRenderer, el } from './base.js';

export default () => createRenderer((root) => root.append(el('p', 'muted', 'Para tu libreta:')));
