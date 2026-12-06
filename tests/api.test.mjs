// Pruebas de la API contra una base PostgreSQL real (en CI, un contenedor; nunca la de producción).
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const URL_DB = process.env.TEST_DATABASE_URL;
const skip = !URL_DB && 'Define TEST_DATABASE_URL para correr las pruebas de la API';
process.env.DATABASE_URL = URL_DB || '';
process.env.APP_PIN = '246810';
process.env.TOKEN_SECRET = 'secreto-de-prueba';

function call(handler, method, body, token) {
  return new Promise(resolve => {
    const req = { method, body, headers: token ? { authorization: 'Bearer ' + token } : {} };
    const res = { statusCode: 200, h: {}, setHeader(k, v) { this.h[k] = v; }, end(s) { resolve({ status: this.statusCode, body: JSON.parse(s) }); } };
    handler(req, res);
  });
}

test('flujo completo de la API', { skip }, async () => {
  const login = (await import('../api/login.js')).default, state = (await import('../api/state.js')).default, ops = (await import('../api/ops.js')).default;
  assert.equal((await call(login, 'POST', { pin: '000000' })).status, 401);
  const { body: { token } } = await call(login, 'POST', { pin: '246810' });
  assert.ok(token);
  assert.equal((await call(state, 'GET', null, 'malo')).status, 401);

  const pid = '80748821';
  const adj = { id: randomUUID(), type: 'stock.adjust', product_id: pid, delta: 3 };
  let r = await call(ops, 'POST', { ops: [adj] }, token);
  const stock0 = r.body.state.products.find(p => p.id === pid).stock;

  const sid = randomUUID();
  const sale = { id: randomUUID(), type: 'sale.create', sale: { id: sid, fecha: '2026-12-05', product_id: pid, q: 2, p: 149990, cup: true, tipo: 'Boleta', vend: 'Nicolas' } };
  r = await call(ops, 'POST', { ops: [sale, sale] }, token);              // enviada dos veces: no se duplica
  let st = r.body.state, s = st.sales.filter(v => v.id === sid);
  assert.equal(s.length, 1);
  assert.equal(s[0].tot, 269982);
  assert.equal(s[0].ded, 2);
  assert.equal(st.products.find(p => p.id === pid).stock, stock0 - 2);

  r = await call(ops, 'POST', { ops: [sale] }, token);                     // reenviada después de un corte
  assert.equal(r.body.state.sales.filter(v => v.id === sid).length, 1);

  const k = { id: randomUUID(), type: 'sale.create', sale: { id: randomUUID(), fecha: '2026-12-05', product_id: pid, q: 1, p: 149990, cup: false, tipo: 'Kiosco', vend: 'Brandon' } };
  r = await call(ops, 'POST', { ops: [k] }, token);
  assert.equal(r.body.state.products.find(p => p.id === pid).stock, stock0 - 2); // Kiosco no descuenta

  r = await call(ops, 'POST', { ops: [{ id: randomUUID(), type: 'sale.void', sale_id: sid }] }, token);
  assert.equal(r.body.state.products.find(p => p.id === pid).stock, stock0);
  assert.equal(r.body.state.sales.some(v => v.id === sid), false);

  r = await call(ops, 'POST', { ops: [{ id: randomUUID(), type: 'meta.set', mes: '2026-12', monto: 8000000 },
    { id: randomUUID(), type: 'product.codes', product_id: pid, cod_corto: '80748821', cod_largo: '6942351427140' },
    { id: randomUUID(), type: 'sale.create', sale: { id: randomUUID(), fecha: 'mal', product_id: pid, q: 1, p: 1, tipo: 'Boleta', vend: 'Nicolas' } }] }, token);
  assert.equal(r.body.state.metas['2026-12'], 8000000);
  assert.equal(r.body.state.products.find(p => p.id === pid).cod_largo, '6942351427140');
  assert.equal(r.body.rejected.length, 1);

  // Devoluciones: son parte del stock total y no se venden por Boleta.
  const op = (type, delta) => ({ id: randomUUID(), type, product_id: pid, delta });
  r = await call(ops, 'POST', { ops: [op('dev.adjust', -999), op('stock.adjust', -999), op('stock.adjust', 3), op('dev.adjust', 2)] }, token);
  let pr = r.body.state.products.find(p => p.id === pid);
  assert.deepEqual([pr.stock, pr.dev], [3, 2]);                          // 3 en tienda, 2 de ellos en devolución
  r = await call(ops, 'POST', { ops: [op('dev.adjust', 5), op('stock.adjust', -3)] }, token);
  pr = r.body.state.products.find(p => p.id === pid);
  assert.deepEqual([pr.stock, pr.dev], [3, 3]);                          // dev no supera el stock; el stock no baja de dev
  r = await call(ops, 'POST', { ops: [op('dev.adjust', -1), { id: randomUUID(), type: 'sale.create', sale: { id: randomUUID(), fecha: '2026-12-05', product_id: pid, q: 3, p: 149990, tipo: 'Boleta', vend: 'Nicolas' } }] }, token);
  pr = r.body.state.products.find(p => p.id === pid);
  assert.deepEqual([pr.stock, pr.dev], [2, 2]);                          // la Boleta solo descuenta la unidad para venta

  // Tres precios: tienda, internet y CMR; 0 en internet/CMR deja el campo vacío.
  r = await call(ops, 'POST', { ops: [{ id: randomUUID(), type: 'price.set', product_id: pid, precio: 159990, precio_internet: 149990, precio_cmr: 139990 }] }, token);
  pr = r.body.state.products.find(p => p.id === pid);
  assert.deepEqual([pr.precio, pr.precio_internet, pr.precio_cmr], [159990, 149990, 139990]);
  r = await call(ops, 'POST', { ops: [{ id: randomUUID(), type: 'price.set', product_id: pid, precio_cmr: 0 }] }, token);
  pr = r.body.state.products.find(p => p.id === pid);
  assert.deepEqual([pr.precio, pr.precio_internet, pr.precio_cmr], [159990, 149990, null]);

  // Venta con CMR: el servidor usa el precio CMR de la base, no el del celular.
  await call(ops, 'POST', { ops: [{ id: randomUUID(), type: 'price.set', product_id: pid, precio_cmr: 139990 }] }, token);
  const sc = randomUUID();
  r = await call(ops, 'POST', { ops: [{ id: randomUUID(), type: 'sale.create', sale: { id: sc, fecha: '2026-12-05', product_id: pid, q: 1, p: 159990, cmr: true, pc: 1, tipo: 'Kiosco', vend: 'Nicolas' } }] }, token);
  const vc = r.body.state.sales.find(v => v.id === sc);
  assert.deepEqual([vc.cmr, vc.dcmr, vc.tot], [true, 20000, 139990]);

  const { db } = await import('../api/_lib.js'); await db().end();
});
