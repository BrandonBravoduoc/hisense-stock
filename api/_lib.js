import crypto from 'node:crypto';
import pg from 'pg';

let pool;
export function db() {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('Falta DATABASE_URL');
    const ssl = /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false };
    pool = new pg.Pool({ connectionString: url, ssl, max: 3, idleTimeoutMillis: 10000 });
  }
  return pool;
}

const b64 = b => Buffer.from(b).toString('base64url');
const sign = data => crypto.createHmac('sha256', process.env.TOKEN_SECRET || '').update(data).digest('base64url');

export function makeToken(days = 30) {
  const body = b64(JSON.stringify({ exp: Date.now() + days * 864e5 }));
  return body + '.' + sign(body);
}

export function checkToken(req) {
  if (!process.env.TOKEN_SECRET) return false;
  const h = req.headers.authorization || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const [body, sig] = t.split('.');
  if (!body || !sig) return false;
  const good = sign(body);
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return false;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}

export function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

export async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const chunks = []; for await (const c of req) chunks.push(c);
  const s = Buffer.concat(chunks).toString();
  return s ? JSON.parse(s) : {};
}

export const version = () => ({
  commit: (process.env.VERCEL_GIT_COMMIT_SHA || 'local').slice(0, 7),
  ref: process.env.VERCEL_GIT_COMMIT_REF || '',
  app: process.env.APP_VERSION || '0.1.0'
});

/** Estado completo que la app necesita para pintar todo. */
export async function loadState(c) {
  const [p, s, m, i, l] = await Promise.all([
    c.query('SELECT id, modelo, cat, cod_corto, cod_largo, ficha, precio, precio_internet, precio_cmr, stock, dev, min FROM products ORDER BY id'),
    c.query(`SELECT id, to_char(fecha,'YYYY-MM-DD') AS f, product_id, modelo, q, p, cup, cmr, dcmr, sub, descu, tot, tipo, vend, late, ded, nota,
             created_at FROM sales WHERE voided_at IS NULL ORDER BY fecha DESC, created_at DESC`),
    c.query('SELECT mes, monto FROM metas'),
    c.query('SELECT k, v FROM info').catch(() => ({ rows: [] })),  // la tabla llega con la migración 008
    c.query(`SELECT DISTINCT ON (product_id, oferta) product_id, oferta, pi_antes, pi, pc_antes, pc, at FROM precios_log
             WHERE at > now() - interval '36 hours' ORDER BY product_id, oferta, at DESC`).catch(() => ({ rows: [] }))  // migración 012
  ]);
  return {
    products: p.rows,
    sales: s.rows,
    metas: Object.fromEntries(m.rows.map(r => [r.mes, r.monto])),
    info: Object.fromEntries(i.rows.map(r => [r.k, r.v])),
    cambiosPrecio: l.rows,
    serverTime: new Date().toISOString(),
    version: version()
  };
}
