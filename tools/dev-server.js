// Servidor local de desarrollo: sirve la carpeta del repositorio sin dependencias.
// Uso: npm run dev            -> http://localhost:5173
//      npm run dev -- --lan   -> también visible desde el celular (misma red wifi)
//      npm run dev -- --port 3000
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

// Devuelve la ruta real del archivo, o null si es una ruta no permitida.
function resolveFile(root, pathname) {
  const file = resolve(root, '.' + pathname);
  const inside = file === root || file.startsWith(root + sep);
  const hidden = pathname.split('/').some((part) => part.startsWith('.'));
  return inside && !hidden ? file : null;
}

function send(res, status, type, body) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

export function createDevServer(root) {
  const base = resolve(root);
  return createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let file = resolveFile(base, pathname);
      if (!file) return send(res, 404, MIME['.txt'], 'No encontrado');
      const info = await stat(file).catch(() => null);
      if (info && info.isDirectory()) file = join(file, 'index.html');
      const body = await readFile(file);
      send(res, 200, MIME[extname(file)] || 'application/octet-stream', body);
    } catch {
      send(res, 404, MIME['.txt'], 'No encontrado');
    }
  });
}

function readOptions(args) {
  const portAt = args.indexOf('--port');
  const port = portAt >= 0 ? Number(args[portAt + 1]) : Number(process.env.PORT) || 5173;
  return { port, lan: args.includes('--lan') };
}

function lanAddresses() {
  return Object.values(networkInterfaces())
    .flat()
    .filter((net) => net && net.family === 'IPv4' && !net.internal)
    .map((net) => net.address);
}

function main() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const { port, lan } = readOptions(process.argv.slice(2));
  const server = createDevServer(root);
  server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
    console.log(`Aprende (desarrollo) en http://localhost:${port}`);
    if (lan) lanAddresses().forEach((ip) => console.log(`En el celular: http://${ip}:${port}`));
    console.log('Para detenerlo: Ctrl + C');
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
