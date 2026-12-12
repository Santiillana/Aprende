// Carga el contenido (JSON) y lo guarda en caché. No dibuja nada.
const SAFE_ID = /^[a-z0-9]+([.-][a-z0-9]+)*$/;

export class ContentError extends Error {
  constructor(file, problem, fix) {
    super(`${file}: ${problem}. Cómo arreglarlo: ${fix}.`);
    this.name = 'ContentError';
    Object.assign(this, { file, problem, fix });
  }
}

// Descarga un JSON y traduce cada fallo a un mensaje que sirva de algo.
async function readJson(fetchFn, url, file) {
  let response;
  try {
    response = await fetchFn(url);
  } catch {
    throw new ContentError(file, 'no se pudo descargar',
      'revisa la conexión y usa un servidor local, no doble clic');
  }
  if (!response.ok) {
    throw new ContentError(file, `el servidor respondió ${response.status}`,
      'revisa que exista con ese nombre exacto, mayúsculas incluidas');
  }
  try {
    return await response.json();
  } catch {
    throw new ContentError(file, 'el JSON está mal escrito',
      'busca comas sobrantes, comillas sin cerrar o comentarios');
  }
}

function assertId(id) {
  if (typeof id !== 'string' || !SAFE_ID.test(id)) {
    throw new ContentError(String(id), 'id no válido',
      'usa minúsculas, números, puntos y guiones');
  }
}

export function createContentLoader({ baseUrl = 'content/', fetchFn = (url) => fetch(url) } = {}) {
  const cache = new Map();

  // Guarda la promesa (no el dato) para no pedir dos veces el mismo archivo.
  async function load(file) {
    if (!cache.has(file)) {
      const request = readJson(fetchFn, baseUrl + file, file);
      request.catch(() => cache.delete(file)); // un fallo no se queda en caché
      cache.set(file, request);
    }
    return structuredClone(await cache.get(file)); // nadie daña la copia guardada
  }

  async function loadById(gameId, folder, id) {
    assertId(gameId);
    assertId(id);
    const file = `games/${gameId}/${folder}/${id}.json`;
    const data = await load(file);
    if (data.id !== id || data.schemaVersion !== 1) {
      throw new ContentError(file, 'el id o la versión no coinciden',
        `pon "id": "${id}" y "schemaVersion": 1`);
    }
    return data;
  }

  const gameOf = (id) => String(id).split('.')[0];
  const loadLesson = (id) => loadById(gameOf(id), 'lessons', id);
  const loadExercise = (id) => loadById(gameOf(id), 'exercises', id);
  const loadScene = (gameId, sceneId) => loadById(gameId, 'scenes', sceneId);

  async function loadGame(id) {
    assertId(id);
    const catalog = await load('catalog.json');
    const entry = catalog.games.find((game) => game.id === id);
    if (!entry || !entry.path) {
      throw new ContentError('catalog.json', `el juego "${id}" no está publicado`,
        'agrégalo al catálogo con su "path"');
    }
    const game = await load(entry.path);
    const dir = entry.path.slice(0, entry.path.lastIndexOf('/') + 1);
    const [profile, concepts, misconceptions, npcs] = await Promise.all(
      ['profile', 'concepts', 'misconceptions', 'npcs'].map((key) => load(dir + game.files[key])),
    );
    const levels = await Promise.all(game.levels.map((level) => loadById(id, 'levels', level)));
    return { ...game, levels, profile, concepts: concepts.items,
      misconceptions: misconceptions.items, npcs: npcs.items };
  }

  const loadTrace = (gameId, traceId) => loadById(gameId, 'traces', traceId);

  return { loadTrace, loadLesson, loadExercise, loadScene, loadGame, clearCache: () => cache.clear() };
}

export const { loadTrace, loadLesson, loadExercise, loadScene, loadGame } = createContentLoader();
