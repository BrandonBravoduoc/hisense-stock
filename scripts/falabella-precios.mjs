// Revisa los precios de los productos Hisense en falabella.com y prepara una migración con los cambios.
// Uso: DATABASE_URL=... node scripts/falabella-precios.mjs [--dry-run]
// Escribe db/migrations/NNN_precios_falabella_AAAAMMDD.sql (si hay cambios) y el resumen en RESUMEN (por defecto resumen-precios.md).
import { readdir, writeFile, appendFile } from 'node:fs/promises';
import pg from 'pg';
import { BUSQUEDAS, parseBusqueda, comparar, sqlCambios, resumen } from './falabella-lib.mjs';

const dry = process.argv.includes('--dry-run');
const url = process.env.DATABASE_URL;
if (!url) { console.error('Falta DATABASE_URL'); process.exit(1); }

const headers = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml', 'Accept-Language': 'es-CL,es;q=0.9'
};
const publicados = new Map();
let paginas = 0, errores = 0;
for (const q of BUSQUEDAS) {
  for (let page = 1; page <= 5; page++) {
    const r = await fetch(`https://www.falabella.com/falabella-cl/search?Ntt=${encodeURIComponent(q)}&page=${page}`, { headers });
    if (!r.ok) { errores++; console.warn(`Falabella respondió ${r.status} en "${q}" página ${page}`); break; }
    const { productos, porPagina, perPage } = parseBusqueda(await r.text());
    paginas++;
    for (const p of productos) publicados.set(p.sku, p);
    if (porPagina < perPage) break;
    await new Promise(res => setTimeout(res, 800)); // sin apuro: una consulta a la vez
  }
}
console.log(`Páginas leídas: ${paginas}, con error: ${errores}, productos Hisense (Falabella/Hisense): ${publicados.size}`);
if (publicados.size < 10) { console.error('Muy pocos productos: la lectura de Falabella falló. No se cambia nada.'); process.exit(2); }

const ssl = /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false };
const c = new pg.Client({ connectionString: url, ssl }); await c.connect();
const { rows } = await c.query('SELECT id, modelo, cod_corto, ficha, precio_internet, precio_cmr FROM products');
await c.end();

const cuando = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' }).format(new Date());
const r = comparar(rows, [...publicados.values()]);
const md = resumen(r, cuando);
console.log(md);
await writeFile(process.env.RESUMEN || 'resumen-precios.md', md);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, md + '\n');

const hayCambios = r.cambios.length + r.ausentes.length > 0;
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `cambios=${hayCambios ? 'si' : 'no'}\nfecha=${cuando.slice(0, 10)}\n`);
if (!hayCambios || dry) process.exit(0);

const nums = (await readdir('db/migrations')).map(f => parseInt(f, 10)).filter(Number.isFinite);
const n = String(Math.max(0, ...nums) + 1).padStart(3, '0');
const file = `db/migrations/${n}_precios_falabella_${cuando.slice(0, 10).replace(/-/g, '')}.sql`;
await writeFile(file, sqlCambios(r, cuando));
console.log('Migración escrita:', file);
