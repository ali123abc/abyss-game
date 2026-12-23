// Serves the game the way GitHub Pages does: under /abyss-game/, with file names that must match exactly.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), BASE = '/abyss-game/', port = Number(process.env.PORT) || 4173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const send = (code, body, type = 'text/plain') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
  if (!url.startsWith(BASE)) return send(404, 'Not found');
  const file = path.join(root, url.slice(BASE.length) || 'index.html');
  if (!file.startsWith(root + path.sep)) return send(404, 'Not found');
  try { send(200, await readFile(file), TYPES[path.extname(file)] || 'application/octet-stream'); } catch { send(404, 'Not found'); }
}).listen(port, () => console.log(`The game is at http://localhost:${port}${BASE}`));
