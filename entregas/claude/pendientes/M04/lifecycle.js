// Pila de limpiezas: lo que una lección o una pantalla abre, lo cierra aquí.
// Las limpiezas corren una sola vez y en orden inverso al registro; si una falla, las demás siguen.
// Tras `dispose()` el objeto queda inactivo: `guard` ignora las llamadas y `add` limpia al instante.

const reportFailure = (error) => console.error('Aprende: falló una limpieza.', error);
const nothing = () => {};

// Una limpieza que falla se avisa, pero nunca frena a las otras (ni el aviso mismo).
function runSafely(task, onError) {
  try {
    task();
  } catch (error) {
    try {
      onError(error);
    } catch {
      // sin nada más que hacer: el aviso también falló
    }
  }
}

// Devuelve la función que ejecuta la limpieza una sola vez y la saca de la pila.
function makeRelease(stack, run, task) {
  let done = false;
  const release = () => {
    if (done) return;
    done = true;
    const at = stack.indexOf(release);
    if (at >= 0) stack.splice(at, 1);
    run(task);
  };
  return release;
}

export function createLifecycle({ onError = reportFailure } = {}) {
  const stack = [];
  let alive = true;
  const run = (task) => runSafely(task, onError);

  return {
    get alive() {
      return alive;
    },

    // Registra una limpieza y devuelve la función que la ejecuta antes de tiempo (una sola vez).
    // Si ya se destruyó (por ejemplo, una carga tardía que llegó después), corre de inmediato.
    add(task) {
      if (typeof task !== 'function') return nothing;
      if (!alive) {
        run(task);
        return nothing;
      }
      const release = makeRelease(stack, run, task);
      stack.push(release);
      return release;
    },

    // Envuelve una acción para que, tras destruir, no haga nada.
    guard: (action) => (...args) => (alive ? action(...args) : undefined),

    dispose() {
      if (!alive) return;
      alive = false;
      while (stack.length > 0) stack.pop()();
    },
  };
}
