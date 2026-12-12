// Arranque: conecta las rutas con el motor de lecciones.
import { router, storage } from './core/index.js';
import { LessonRunner } from './engine/index.js';

const host = document.querySelector('#app');
const home = host.innerHTML;
let runner = null;
let turn = 0;

// Sin almacenamiento la app sigue funcionando, pero hay que avisar (M02).
const warning = document.createElement('p');
warning.className = 'notice notice--warn page';
warning.textContent = 'Este navegador no deja guardar: tu avance se perderá al cerrar.';
const showWarning = ({ mode }) => {
  if (mode === 'memory') host.before(warning);
  else warning.remove();
};
showWarning(storage.status());
storage.onModeChange(showWarning);

router.define('home', '/').define('lesson', '/leccion/:id');

async function open(route) {
  const mine = ++turn;
  runner?.destroy();
  runner = null;
  if (route.name !== 'lesson') {
    host.innerHTML = home;
    return;
  }
  const { pantalla, modo } = route.query;
  // Cada visita pinta en su propia caja: una carga atrasada no pisa la portada.
  const box = document.createElement('div');
  host.replaceChildren(box);
  try {
    const mounted = await LessonRunner.mount(box, route.params.id, {
      mode: modo === 'proyeccion' ? 'projection' : undefined,
      screen: pantalla ? Number(pantalla) - 1 : undefined,
      onExit: () => router.go('/'),
    });
    if (mine !== turn) mounted.destroy();
    else runner = mounted;
  } catch (error) {
    if (mine === turn) box.textContent = error.message;
  }
}

router.onChange(open);
router.start();
