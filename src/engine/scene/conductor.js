// Director de orquesta: reparte el mismo estado a todos los instrumentos.
import { bus } from '../../core/index.js';

// Función pura: el estado del paso i es igual se llegue avanzando, retrocediendo o saltando.
export function stateAt(trace, i) {
  const step = trace.steps[i];
  return {
    ...structuredClone(step),
    index: i,
    total: trace.steps.length,
    output: trace.steps.slice(0, i + 1).map((s) => s.output).filter((o) => o !== null),
  };
}

export function createConductor({ emit = (name, data) => bus.emit(name, data) } = {}) {
  const instruments = new Map();
  let trace = null;
  let index = 0;
  let timer = null;
  let speed = 1;

  const draw = (instrument) => instrument.render(stateAt(trace, index));

  function seek(target) {
    if (!trace) return;
    index = Math.min(Math.max(target, 0), trace.steps.length - 1);
    instruments.forEach(draw);
    emit('trace:step', { index });
    if (index === trace.steps.length - 1) {
      pause();
      emit('trace:end', {});
    }
  }

  function pause() {
    clearInterval(timer);
    timer = null;
  }

  return {
    load(next) {
      pause();
      trace = next;
      instruments.forEach((i) => i.reset());
      seek(0);
    },
    attach(instrument) {
      instruments.set(instrument.id, instrument);
      if (trace) draw(instrument);
    },
    step: () => seek(index + 1),
    back: () => seek(index - 1),
    seek,
    pause,
    play() {
      pause();
      if (index === trace.steps.length - 1) seek(0);
      timer = setInterval(() => seek(index + 1), 1600 / speed);
    },
    setSpeed(value) {
      speed = value;
      if (timer) this.play();
    },
    playing: () => timer !== null,
    destroy: pause,
  };
}
