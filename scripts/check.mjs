// Revisa la sintaxis de la API y del script de la app (lo usa el workflow de CI).
import { readFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const files = [...(await readdir('api')).map(f => 'api/' + f), 'public/rules.js', 'public/sw.js', 'db/migrate.mjs'].filter(f => /\.m?js$/.test(f));
for (const f of files) execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });
const html = await readFile('public/index.html', 'utf8');
const m = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!m) throw new Error('No se encontró el script de la app en index.html');
const tmp = path.join(mkdtempSync(path.join(os.tmpdir(), 'chk-')), 'app.mjs');
writeFileSync(tmp, m[1].replace("from './rules.js'", "from '" + path.resolve('public/rules.js') + "'"));
execFileSync(process.execPath, ['--check', tmp], { stdio: 'inherit' });
JSON.parse(await readFile('public/manifest.webmanifest', 'utf8'));
console.log('OK:', files.length + 1, 'archivos revisados');
