// Validador de contenido (versión de cimientos, módulo M00).
// Por ahora solo comprueba que todo JSON de content/ se pueda leer.
// El módulo M03 lo reemplaza por el validador completo (esquemas y reglas pedagógicas).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const contentDir = join(root, 'content');

function jsonFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return jsonFiles(path);
    return entry.name.endsWith('.json') ? [path] : [];
  });
}

function findProblems(files) {
  const problems = [];
  for (const file of files) {
    try {
      JSON.parse(readFileSync(file, 'utf8'));
    } catch (error) {
      problems.push(`${relative(root, file)}: JSON inválido (${error.message}). Revisa comas y comillas.`);
    }
  }
  return problems;
}

const files = existsSync(contentDir) ? jsonFiles(contentDir) : [];
const problems = findProblems(files);

if (problems.length > 0) {
  problems.forEach((problem) => console.error(problem));
  process.exit(1);
}
console.log(`validate: ${files.length} archivo(s) JSON en content/, todos legibles. (Reglas completas: módulo M03)`);
