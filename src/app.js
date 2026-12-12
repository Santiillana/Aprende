// Arranque: conecta las rutas con el motor de lecciones.
import { router } from './core/index.js';
import { LessonRunner } from './engine/index.js';

const host = document.querySelector('#app');
const home = host.innerHTML;
let runner = null;
let turn = 0;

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
  try {
    const mounted = await LessonRunner.mount(host, route.params.id, {
      mode: modo === 'proyeccion' ? 'projection' : undefined,
      screen: pantalla ? Number(pantalla) - 1 : undefined,
      onExit: () => router.go('/'),
    });
    if (mine !== turn) mounted.destroy();
    else runner = mounted;
  } catch (error) {
    if (mine === turn) host.textContent = error.message;
  }
}

router.onChange(open);
router.start();
