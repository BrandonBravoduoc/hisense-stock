// Revisa los precios de los productos Hisense en falabella.com y los actualiza en la base.
// Uso: DATABASE_URL=... node scripts/falabella-precios.mjs [--dry-run]
//   --dry-run: solo muestra el resumen, no cambia nada.
// Cambios de más del 50 % no se aplican (posible error de lectura): quedan en el resumen.
import { writeFile, appendFile } from 'node:fs/promises';
import pg from 'pg';
import { BUSQUEDAS, parseBusqueda, comparar, separarDudosos, sqlCambios, resumen } from './falabella-lib.mjs';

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
try {
  const { rows } = await c.query('SELECT id, modelo, cod_corto, ficha, precio_internet, precio_cmr FROM products');
  const cuando = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' }).format(new Date());
  const r = comparar(rows, [...publicados.values()]);
  const { ok, dudosos } = separarDudosos(r.cambios);
  const aplicar = { ...r, cambios: ok, dudosos };
  const md = resumen(aplicar, cuando);
  console.log(md);
  await writeFile(process.env.RESUMEN || 'resumen-precios.md', md);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, md + '\n');
  if (dry) process.exit(0);

  await c.query('BEGIN');
  await c.query(sqlCambios(aplicar, cuando)); // también actualiza la fecha de la última revisión
  for (const x of ok) await c.query(
    'INSERT INTO precios_log (product_id, modelo, oferta, pi_antes, pi, pc_antes, pc) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [x.id, x.modelo, x.oferta, x.antes[0] ?? null, x.ahora[0], x.antes[1] ?? null, x.ahora[1]]);
  for (const a of r.ausentes) await c.query(
    "INSERT INTO precios_log (product_id, modelo, oferta, pi_antes, pi, pc_antes, pc) SELECT id, modelo, 'Falabella', NULL, NULL, NULL, NULL FROM products WHERE id = $1", [a.id]);
  await c.query('COMMIT');
  console.log(`Aplicado: ${ok.length} cambios de precio, ${r.ausentes.length} sin publicar, ${dudosos.length} dudosos sin aplicar.`);
} catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { await c.end(); }
