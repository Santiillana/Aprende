// Revisa las reglas de dependencia entre carpetas de src/ (documento de diseño, 5.3).
//   core ← ui ← engine ← game ← app.js
//   pseint/ y flow/ son librerías puras: no importan de ninguna otra carpeta.
//   Entre carpetas distintas solo se importa el index.js público de la carpeta.
//   Cero dependencias externas en ejecución.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Número de capa: una carpeta solo puede importar de capas iguales o menores.
// «exercises» se trata como capa de «engine» hasta el módulo M10 (ver docs/DECISIONS.md, D-002).
const LAYERS = { core: 0, ui: 1, engine: 2, exercises: 2, game: 3, app: 4 };
const PURE = new Set(['pseint', 'flow']);

const IMPORT_RE =
  /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function listJsFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listJsFiles(path);
    return /\.m?js$/.test(entry.name) ? [path] : [];
  });
}

function stripComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|\s)\/\/.*$/gm, '$1');
}

function findImports(code) {
  const clean = stripComments(code);
  const found = [];
  for (const match of clean.matchAll(IMPORT_RE)) {
    const spec = match[1] ?? match[2] ?? match[3];
    const line = clean.slice(0, match.index).split('\n').length;
    found.push({ spec, line });
  }
  return found;
}

// «src/ui/x.js» -> «ui»; «src/app.js» -> «app»; fuera de src -> null.
function topFolder(srcDir, path) {
  const rel = relative(srcDir, path);
  if (rel.startsWith('..')) return null;
  const first = rel.split(sep)[0];
  return first === 'app.js' ? 'app' : first;
}

function judge(srcDir, file, spec) {
  if (!spec.startsWith('.')) {
    return `«${spec}» es una dependencia externa. Aprende no usa dependencias en ejecución.`;
  }
  const target = resolve(dirname(file), spec);
  const from = topFolder(srcDir, file);
  const to = topFolder(srcDir, target);
  if (to === null) return `«${spec}» sale de la carpeta src/.`;
  if (from === to) return null;
  if (!(from in LAYERS) && !PURE.has(from)) return `la carpeta src/${from}/ no existe en el diseño (ver 5.2).`;
  if (PURE.has(from)) return `src/${from}/ es una librería pura: no puede importar de src/${to}/.`;
  if (to !== 'app' && !(to in LAYERS) && !PURE.has(to)) return `src/${to}/ no existe en el diseño (ver 5.2).`;
  if (to === 'app') return 'ninguna carpeta puede importar src/app.js.';
  if (!PURE.has(to) && LAYERS[to] > LAYERS[from]) {
    return `src/${from}/ no puede importar de src/${to}/ (capa superior). Orden: core ← ui ← engine ← game ← app.`;
  }
  if (target !== join(srcDir, to, 'index.js')) {
    return `entre carpetas solo se importa su index.js público: usa «src/${to}/index.js».`;
  }
  return null;
}

export function checkImports(srcDir) {
  const violations = [];
  for (const file of listJsFiles(srcDir)) {
    for (const { spec, line } of findImports(readFileSync(file, 'utf8'))) {
      const message = judge(srcDir, file, spec);
      if (message) violations.push({ file: relative(dirname(srcDir), file), line, spec, message });
    }
  }
  return violations;
}

function main() {
  const srcDir = fileURLToPath(new URL('../src', import.meta.url));
  const violations = checkImports(srcDir);
  if (violations.length === 0) {
    console.log('check:imports: sin importaciones prohibidas.');
    return;
  }
  violations.forEach((v) => console.error(`${v.file.split(sep).join('/')}:${v.line} — ${v.message}`));
  console.error(`\ncheck:imports: ${violations.length} importación(es) prohibida(s).`);
  process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
