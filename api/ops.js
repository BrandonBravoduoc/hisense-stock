import { db, send, checkToken, readBody, loadState } from './_lib.js';
import { saleCalc, dedFor, TIPOS, VEND, eanNorm } from '../public/rules.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const int = (v, min = -1e9, max = 1e9) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw new Error('Número inválido'); return n; };
const txt = (v, max = 200) => v == null ? null : String(v).slice(0, max);
const DATE = /^\d{4}-\d{2}-\d{2}$/, MES = /^\d{4}-\d{2}$/;

async function product(c, id) {
  const r = await c.query('SELECT id, modelo, stock, dev, precio_cmr FROM products WHERE id = $1 FOR UPDATE', [String(id)]);
  if (!r.rowCount) throw new Error('Producto no existe');
  return r.rows[0];
}

/** Aplica una operación dentro de la transacción del cliente c. */
async function apply(c, op) {
  switch (op.type) {
    case 'sale.create': {
      const s = op.sale || {};
      if (!UUID.test(s.id || '')) throw new Error('Venta sin id');
      if (!DATE.test(s.fecha || '')) throw new Error('Fecha inválida');
      if (!TIPOS.includes(s.tipo)) throw new Error('Tipo inválido');
      if (!VEND.includes(s.vend)) throw new Error('Vendedor inválido');
      const pr = await product(c, s.product_id);
      // El precio CMR sale de la base, no del celular: el descuento solo se aplica si el modelo lo tiene.
      const k = saleCalc({ q: int(s.q, 1, 999), p: int(s.p, 1, 1e8), cup: !!s.cup, cmr: !!s.cmr, pc: pr.precio_cmr || 0 });
      const ded = dedFor(s.tipo, k.q, pr.stock - pr.dev); // solo descuenta unidades para venta, no las en devolución
      await c.query(`INSERT INTO sales (id, fecha, product_id, modelo, q, p, cup, cmr, dcmr, sub, descu, tot, tipo, vend, late, ded, nota)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT (id) DO NOTHING`,
        [s.id, s.fecha, pr.id, pr.modelo, k.q, k.p, !!s.cup, k.dcmr > 0, k.dcmr, k.sub, k.descu, k.tot, s.tipo, s.vend, !!s.late, ded, txt(s.nota)]);
      if (ded) {
        await c.query('UPDATE products SET stock = stock - $2, updated_at = now() WHERE id = $1', [pr.id, ded]);
        await c.query('INSERT INTO movements (product_id, d_stock, nota) VALUES ($1, $2, $3)', [pr.id, -ded, `Venta ${s.tipo} · ${s.vend}`]);
      }
      return;
    }
    case 'sale.void': {
      const r = await c.query('UPDATE sales SET voided_at = now() WHERE id = $1 AND voided_at IS NULL RETURNING product_id, ded', [String(op.sale_id)]);
      if (r.rowCount && r.rows[0].ded) {
        await c.query('UPDATE products SET stock = stock + $2, updated_at = now() WHERE id = $1', [r.rows[0].product_id, r.rows[0].ded]);
        await c.query('INSERT INTO movements (product_id, d_stock, nota) VALUES ($1, $2, $3)', [r.rows[0].product_id, r.rows[0].ded, 'Venta anulada']);
      }
      return;
    }
    case 'stock.adjust':
    case 'dev.adjust': {
      const col = op.type === 'stock.adjust' ? 'stock' : 'dev', d = int(op.delta, -9999, 9999);
      const pr = await product(c, op.product_id);
      // Las devoluciones son parte del stock total: dev nunca supera stock y stock nunca baja de dev.
      const nv = col === 'dev' ? Math.min(pr.stock, Math.max(0, pr.dev + d)) : Math.max(pr.dev, pr.stock + d);
      await c.query(`UPDATE products SET ${col} = $2, updated_at = now() WHERE id = $1`, [pr.id, nv]);
      await c.query(`INSERT INTO movements (product_id, ${col === 'stock' ? 'd_stock' : 'd_dev'}, nota) VALUES ($1, $2, $3)`, [pr.id, nv - pr[col], txt(op.nota) || 'Ajuste']);
      return;
    }
    case 'price.set': {
      await product(c, op.product_id);
      // Precio tienda (precio), internet y CMR: solo se cambian los que vienen en la operación; 0 en internet/CMR = sin precio.
      const set = [], val = [String(op.product_id)];
      if (op.precio !== undefined) { val.push(int(op.precio, 0, 1e8)); set.push(`precio = $${val.length}`); }
      for (const k of ['precio_internet', 'precio_cmr']) if (op[k] !== undefined) { val.push(int(op[k], 0, 1e8) || null); set.push(`${k} = $${val.length}`); }
      if (set.length) await c.query(`UPDATE products SET ${set.join(', ')}, updated_at = now() WHERE id = $1`, val);
      return;
    }
    case 'meta.set': {
      if (!MES.test(op.mes || '')) throw new Error('Mes inválido');
      const monto = int(op.monto, 0, 1e11);
      if (monto) await c.query('INSERT INTO metas (mes, monto) VALUES ($1,$2) ON CONFLICT (mes) DO UPDATE SET monto = EXCLUDED.monto', [op.mes, monto]);
      else await c.query('DELETE FROM metas WHERE mes = $1', [op.mes]);
      return;
    }
    case 'product.codes': {
      await product(c, op.product_id);
      const largo = txt(op.cod_largo, 40);
      if (largo && !eanNorm(largo)) throw new Error('Código largo inválido: debe ser un EAN-13 con su dígito verificador');
      await c.query('UPDATE products SET cod_corto = $2, cod_largo = $3, updated_at = now() WHERE id = $1',
        [String(op.product_id), txt(op.cod_corto, 40) || null, largo ? eanNorm(largo) : null]);
      return;
    }
    default: throw new Error('Operación desconocida');
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  if (!checkToken(req)) return send(res, 401, { error: 'Sesión no válida' });
  let body; try { body = await readBody(req); } catch { return send(res, 400, { error: 'Solicitud inválida' }); }
  const list = Array.isArray(body.ops) ? body.ops.slice(0, 200) : [];
  const applied = [], rejected = [];
  const c = await db().connect();
  try {
    for (const op of list) {
      if (!op || !UUID.test(op.id || '')) { rejected.push({ id: op && op.id, error: 'Operación sin id' }); continue; }
      try {
        await c.query('BEGIN');
        const r = await c.query('INSERT INTO ops (id, type) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING RETURNING id', [op.id, String(op.type)]);
        if (r.rowCount) await apply(c, op);   // si ya estaba aplicada, no se repite
        await c.query('COMMIT');
        applied.push(op.id);
      } catch (e) {
        await c.query('ROLLBACK').catch(() => {});
        rejected.push({ id: op.id, error: e.message });
      }
    }
    send(res, 200, { applied, rejected, state: await loadState(c) });
  } catch (e) { console.error(e); send(res, 500, { error: 'Error del servidor' }); }
  finally { c.release(); }
}
