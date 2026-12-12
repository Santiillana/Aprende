// Reglas de contenido que un esquema no puede ver.
export const list = (x) => (Array.isArray(x) ? x : []);
const plain = (t) => String(t).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const uses = (text, term) => new RegExp(
  `(?<![\\p{L}\\p{N}])${plain(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es)?(?![\\p{L}\\p{N}])`, 'u',
).test(plain(text));

export function checkRefs(game, report) {
  const need = (map, id, file, what, screen) => {
    if (id && !map.has(id)) report.error(file, `${what} "${id}" no existe`, 'créalo o corrige el id', screen);
  };
  for (const { file, data } of game.lessons.values()) {
    [...list(data.concepts), ...list(data.requires)].forEach((id) => need(game.concepts, id, file, 'el concepto'));
    list(data.misconception).forEach((id) => need(game.misconceptions, id, file, 'el malentendido'));
    for (const s of list(data.screens)) {
      need(game.scenes, s.scene, file, 'la escena', s.id);
      need(game.exercises, s.exerciseId, file, 'el ejercicio', s.id);
      need(game.traces, s.traceId, file, 'el trace', s.id);
    }
  }
  for (const { file, data } of game.exercises.values()) {
    list(data.concepts).forEach((id) => need(game.concepts, id, file, 'el concepto'));
    list(data.feedback).forEach((f) => need(game.misconceptions, f.misconception, file, 'el malentendido'));
  }
  for (const { file, data } of game.levels.values()) {
    list(data.lessons).forEach((id) => need(game.lessons, id, file, 'la lección'));
    list(data.challenges).forEach((id) => need(game.exercises, id, file, 'el reto'));
    need(game.bosses, data.boss, file, 'el jefe');
  }
  for (const { file, data } of game.bosses.values()) {
    list(data.phases).forEach((p) => need(game.exercises, p.exerciseId, file, 'el ejercicio'));
  }
}

function checkNarration(file, screen, report) {
  for (const step of list(screen.steps)) {
    const words = String(step.text ?? '').trim().split(/\s+/).length;
    if (words > 50) report.error(file, `narración de ${words} palabras (máximo 50)`, 'pártela en sub-pasos', screen.id);
    else if (words >= 35) report.warn(file, `narración larga: ${words} palabras`, 'recórtala', screen.id);
  }
}

// Ley 5: nunca más de 3 pantallas seguidas sin que el aprendiz haga algo.
export function checkScreens(game, report) {
  for (const { file, data } of game.lessons.values()) {
    let passive = 0;
    const seen = new Set();
    for (const screen of list(data.screens)) {
      if (seen.has(screen.id)) report.error(file, `pantalla "${screen.id}" repetida`, 'usa un id único', screen.id);
      seen.add(screen.id);
      checkNarration(file, screen, report);
      list(screen.newTerms).filter((t) => !game.glossary.some((g) => g.term === t))
        .forEach((t) => report.error(file, `"${t}" no está en el glosario`, 'agrégalo a glossary.json', screen.id));
      passive = screen.type === 'exercise' ? 0 : passive + 1;
      if (passive === 3) report.warn(file, '3 pantallas seguidas sin acción', 'mete un ejercicio', screen.id);
      if (passive === 4) report.error(file, 'más de 3 pantallas sin acción', 'mete un ejercicio antes', screen.id);
    }
  }
}

function screenText(screen, game) {
  const ex = game.exercises.get(screen.exerciseId)?.data ?? {};
  return [screen.title, screen.alt, ...list(screen.steps).map((s) => s.text), ex.prompt, ex.explain,
    ...list(ex.hints), ...list(ex.feedback).map((f) => f.message), ...list(ex.data?.options)]
    .filter(Boolean).join('\n');
}

function checkLessonTerms(lesson, level, state, report) {
  const { file, data } = lesson;
  list(data.screens).forEach((screen, i) => {
    list(screen.newTerms).forEach((t) => state.known.add(t));
    const text = `${i === 0 ? data.title : ''}\n${screenText(screen, state.game)}`;
    for (const { term, concept } of state.game.glossary) {
      if (state.known.has(term) || !uses(text, term)) continue;
      if (list(level.assumes).includes(concept)) {
        report.warn(file, `"${term}" se da por sabido`, 'publica la lección que lo explica', screen.id);
      } else {
        report.error(file, `usa "${term}" antes de explicarlo`,
          'quítalo o preséntalo en newTerms en esta pantalla o en una anterior', screen.id);
      }
    }
  });
}

// Recorre la ruta en orden: nivel por nivel, lección por lección.
export function checkTerms(game, report) {
  const state = { game, known: new Set() };
  const routed = new Set();
  for (const levelId of list(game.info.levels)) {
    const { file, data: level } = game.levels.get(levelId) ?? { data: {} };
    list(level.assumes).filter((id) => !game.lessons.has(game.concepts.get(id)?.lesson))
      .forEach((id) => report.warn(file, `da por sabido "${id}", aún sin publicar`, 'publica esa lección'));
    for (const id of list(level.lessons)) {
      routed.add(id);
      if (game.lessons.has(id)) checkLessonTerms(game.lessons.get(id), level, state, report);
    }
  }
  for (const [id, { file }] of game.lessons) {
    if (!routed.has(id)) report.warn(file, 'ningún nivel la incluye', 'agrégala a un archivo de levels/');
  }
}

export function checkFeedback(game, report) {
  for (const { file, data } of game.exercises.values()) {
    const { options, answer } = data.data ?? {};
    list(options).filter((o) => o !== answer && !list(data.feedback).some((f) => f.match === o))
      .forEach((o) => report.error(file, `la opción errónea "${o}" no tiene retroalimentación`,
        'agrega un feedback con ese "match"'));
  }
}

const RAW_STYLE = /style\s*=|<style|\b(rgb|hsl)a?\(|#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b/i;

export function checkStyles(files, report) {
  const visit = (value, file) => {
    if (typeof value === 'string' && RAW_STYLE.test(value)) {
      report.error(file, `estilo o color a mano en "${value.slice(0, 40)}"`, 'usa los tokens de tokens.css');
    } else if (value && typeof value === 'object') Object.values(value).forEach((v) => visit(v, file));
  };
  for (const [file, data] of files) visit(data, file);
}
