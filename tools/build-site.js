// Arma la carpeta _site con lo que se publica en GitHub Pages.
// Solo se publica lo que el navegador necesita; tools/, tests/ y docs/ se quedan fuera.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Si más adelante se agregan archivos en la raíz (por ejemplo el service worker), se anotan aquí.
const PUBLISHED = ['index.html', 'styleguide.html', 'styleguide-scenes.html', 'src', 'content', 'assets'];

// Los .gitkeep y los README.md de cada carpeta son para quien trabaja en el repo, no para el sitio.
const NOT_PUBLISHED = /(^|[\\/])(\.gitkeep|README\.md)$/;

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, '_site');

rmSync(out, { recursive: true, force: true });
mkdirSync(out);

for (const name of PUBLISHED) {
  const from = join(root, name);
  if (!existsSync(from)) continue;
  cpSync(from, join(out, name), { recursive: true, filter: (src) => !NOT_PUBLISHED.test(src) });
}

// Sin Jekyll: GitHub Pages sirve los archivos tal cual.
writeFileSync(join(out, '.nojekyll'), '');
console.log('Sitio armado en _site/');
