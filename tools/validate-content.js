// Uso: npm run validate
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkSchema } from './validate/schema.js';
import { list, checkRefs, checkScreens, checkTerms, checkFeedback, checkStyles } from './validate/rules.js';

const SINGLE = { 'game.json': 'game', 'profile.json': 'profile', 'concepts.json': 'concept',
  'misconceptions.json': 'misconception', 'npcs.json': 'npc' };
const FOLDERS = { levels: 'level', lessons: 'lesson', exercises: 'exercise', scenes: 'scene',
  bosses: 'boss', traces: 'trace' };

export async function readContent(root = 'content') {
  const content = { files: new Map(), schemas: new Map(), broken: [] };
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  for (const entry of entries.filter((e) => e.isFile() && e.name.endsWith('.json'))) {
    const path = join(entry.parentPath, entry.name);
    const file = relative(root, path).replaceAll('\\', '/');
    try {
      const data = JSON.parse(await readFile(path, 'utf8'));
      if (file.startsWith('schemas/')) content.schemas.set(entry.name, data);
      else content.files.set(file, data);
    } catch (error) {
      content.broken.push({ file, detail: error.message });
    }
  }
  return content;
}

const mapName = (kind) => (kind === 'boss' ? 'bosses' : `${kind}s`);

function createReport() {
  const report = { errors: [], warnings: [] };
  const add = (bucket) => (file, problem, fix, screen) => {
    const where = `content/${file ?? '?'}${screen ? ` [pantalla ${screen}]` : ''}`;
    const line = `${where}: ${problem}. Cómo arreglarlo: ${fix}.`;
    if (!bucket.includes(line)) bucket.push(line);
  };
  return Object.assign(report, { error: add(report.errors), warn: add(report.warnings) });
}

function emptyGame(glossary) {
  const game = { info: {}, glossary };
  [...Object.values(FOLDERS), 'concept', 'misconception', 'npc']
    .forEach((kind) => { game[mapName(kind)] = new Map(); });
  return game;
}

// Guarda un archivo en el índice del juego y avisa de ids repetidos o nombres cambiados.
function indexFile(game, file, data, kind, report) {
  if (kind === 'game') { game.info = data; return; }
  if (kind === 'profile') return;
  const map = game[mapName(kind)];
  const isCollection = ['concept', 'misconception', 'npc'].includes(kind);
  for (const item of isCollection ? list(data.items) : [data]) {
    if (map.has(item.id)) report.error(file, `id "${item.id}" repetido`, 'usa un id único');
    map.set(item.id, isCollection ? item : { file, data: item });
  }
  if (!isCollection && basename(file, '.json') !== data.id) {
    report.error(file, `el id "${data.id}" no coincide con el nombre`, 'llama el archivo igual que su id');
  }
}

function loadGames(content, report) {
  const games = new Map();
  const glossary = list(content.files.get('glossary.json')?.terms);
  for (const [file, data] of content.files) {
    const [top, id, ...rest] = file.split('/');
    if (top !== 'games') continue;
    const kind = rest.length === 1 ? SINGLE[rest[0]] : FOLDERS[rest[0]];
    if (!kind) { report.warn(file, 'tipo de archivo sin esquema', 'muévelo o créale un esquema'); continue; }
    checkSchema(content.schemas, `${kind}.schema.json`, data).forEach((e) => {
      const screen = e.path[0] === 'screens' ? data.screens?.[e.path[1]]?.id : undefined;
      report.error(file, e.problem, e.fix, screen);
    });
    if (!games.has(id)) games.set(id, emptyGame(glossary));
    indexFile(games.get(id), file, data, kind, report);
  }
  return games;
}

function checkIndexes(content, games, report) {
  for (const entry of list(content.files.get('catalog.json')?.games)) {
    if (entry.status === 'active' && !content.files.has(entry.path)) {
      report.error('catalog.json', `no existe "${entry.path}"`, 'corrige el "path"');
    }
  }
  for (const { term, concept, lesson } of list(content.files.get('glossary.json')?.terms)) {
    const all = [...games.values()];
    if (!all.some((g) => g.concepts.has(concept) && g.lessons.has(lesson))) {
      report.error('glossary.json', `"${term}" apunta a un concepto o lección que no existe`, 'corrige los ids');
    }
  }
}

export function validateContent(content) {
  const report = createReport();
  content.broken.forEach(({ file, detail }) =>
    report.error(file, `JSON mal escrito (${detail})`, 'busca comas sobrantes o comillas sin cerrar'));
  const games = loadGames(content, report);
  for (const game of games.values()) {
    [checkRefs, checkScreens, checkTerms, checkFeedback].forEach((rule) => rule(game, report));
  }
  checkIndexes(content, games, report);
  checkStyles(content.files, report);
  return { errors: report.errors, warnings: report.warnings };
}

export const validateAll = async (root) => validateContent(await readContent(root));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { errors, warnings } = await validateAll(process.argv[2]);
  warnings.forEach((line) => console.warn(`AVISO  ${line}`));
  errors.forEach((line) => console.error(`ERROR  ${line}`));
  console.log(`\n${errors.length} error(es), ${warnings.length} aviso(s).`);
  process.exitCode = errors.length ? 1 : 0;
}
