// Servidor local para probar: sirve public/ y ejecuta las funciones de /api como lo haría Vercel.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const port = Number(process.env.PORT || 3000);
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    try { const mod = await import(path.join(root, 'api', u.pathname.slice(5).replace(/[^a-z]/g, '') + '.js')); return mod.default(req, res); }
    catch (e) { res.statusCode = 404; return res.end('{}'); }
  }
  const file = path.join(root, 'public', u.pathname === '/' ? 'index.html' : path.normalize(u.pathname));
  try { const b = await readFile(file); res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream'); res.end(b); }
  catch { res.statusCode = 404; res.end('No encontrado'); }
}).listen(port, () => console.log('http://localhost:' + port));
