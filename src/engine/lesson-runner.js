// Reproduce una lección (datos) pantalla por pantalla. No dibuja escenas ni ejercicios.
import { a11y, bus } from '../core/index.js';
import { applyTheme } from '../ui/index.js';
import { loadLesson } from './content-loader.js';
import { backward, clampScreen, forward, stepCount } from './position.js';
import { savedScreen, saveScreen } from './progress.js';
import { createScreen } from './screens/registry.js';
import { createView } from './view.js';

const INTERACTIVE = 'button, a, input, textarea, select, summary';

async function mount(host, lessonId, { mode, screen, onExit, load = loadLesson } = {}) {
  const lesson = await load(lessonId);
  const { screens } = lesson;
  const themeBefore = document.documentElement.getAttribute('data-theme');
  if (mode === 'projection') applyTheme('projection');
  let position = { screen: clampScreen(screens, screen ?? savedScreen(lessonId)), step: 0 };
  let renderer = null;
  const view = createView(host, lesson, { onBack: () => back(), onNext: () => next() });

  function show(moved) {
    const current = screens[position.screen];
    renderer?.destroy();
    renderer = createScreen(current.type);
    view.update(current, position, !forward(screens, position));
    renderer.render(current, { el: view.stage, step: position.step, steps: stepCount(current), mode, lesson });
    if (!moved) return;
    saveScreen(lessonId, position.screen);
    bus.emit('lesson:screen', { lessonId, screenId: current.id });
    a11y.moveFocus(view.title);
  }

  function next() {
    const target = forward(screens, position);
    if (!target) {
      saveScreen(lessonId, 0); // la próxima vez empieza de nuevo
      bus.emit('lesson:complete', { lessonId });
      onExit?.();
      return;
    }
    const moved = target.screen !== position.screen;
    position = target;
    show(moved);
  }

  function back() {
    const target = backward(screens, position);
    const moved = target.screen !== position.screen;
    position = target;
    show(moved);
  }

  function goTo(index) {
    position = { screen: clampScreen(screens, index), step: 0 };
    show(true);
  }

  function onKey(event) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') onExit?.();
    else if (event.target.closest?.('input, textarea, select')) return;
    else if (event.key === 'ArrowLeft') back();
    else if (event.key === 'ArrowRight') next();
    else if (event.key === ' ' && !event.target.closest?.(INTERACTIVE)) {
      event.preventDefault();
      next();
    }
  }

  function destroy() {
    document.removeEventListener('keydown', onKey);
    renderer?.destroy();
    view.remove();
    if (mode !== 'projection') return;
    if (themeBefore) applyTheme(themeBefore);
    else document.documentElement.removeAttribute('data-theme');
  }

  document.addEventListener('keydown', onKey);
  bus.emit('lesson:start', { lessonId });
  show(true);
  return { next, back, goTo, destroy };
}

export const LessonRunner = { mount };
