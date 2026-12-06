import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBusqueda, comparar, sqlCambios, resumen, modeloDe } from '../scripts/falabella-lib.mjs';

const pagina = results => `<html><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { results, pagination: { perPage: 48 } } } })}</script></html>`;
const r = (skuId, productId, sellerName, displayName, cmr, ev, normal, brand = 'HISENSE') => ({ skuId, productId, sellerName, displayName, brand,
  prices: [cmr && { type: 'cmrPrice', price: [cmr] }, ev && { type: 'eventPrice', price: [ev] }, normal && { type: 'normalPrice', price: [normal] }].filter(Boolean) });

test('lee productos Hisense vendidos por Falabella o Hisense', () => {
  const { productos } = parseBusqueda(pagina([
    r('80845333', '80845333', 'Falabella', 'Smart Tv 50" Qled Hd 50Q4Sv', null, '234.990', '399.990'),
    r('152164053', '152164052', 'Hisense', 'SMART TV 50 Hi QLED FHD 50Q4SV', '229.990', '234.990', '349.990'),
    r('156396922', '156396920', 'Tottus', 'SMART TV 50 Hi QLED FHD 50Q4SV', null, '249.990', '349.990'),
    r('1', '1', 'Falabella', 'Smart TV 50 Samsung', null, '1', '1', 'SAMSUNG')
  ]));
  assert.equal(productos.length, 2);
  assert.deepEqual(productos[1], { sku: '152164053', pid: '152164052', vendedor: 'Hisense', nombre: 'SMART TV 50 Hi QLED FHD 50Q4SV', cmr: 229990, internet: 234990, normal: 349990 });
  assert.equal(modeloDe('Smart TV 55" RGB Mini LED 4K UHD Google TV 55UR8SG'), '55UR8SG');
});

test('compara con la base y arma la migración', () => {
  const products = [
    { id: '80845333', modelo: '50Q4SV', cod_corto: '80845333', precio_internet: 234990, precio_cmr: null, ficha: { h: { sku: '152164053', pi: 234990, pc: 229990 } } },
    { id: '80748819', modelo: '75QD68SG', cod_corto: '80748819', precio_internet: 599990, precio_cmr: 589990, ficha: {} },
    { id: '80151532', modelo: '55Q6QV', cod_corto: '80151532', precio_internet: 319990, precio_cmr: null, ficha: {} }
  ];
  const pub = [
    { sku: '80845333', pid: '80845333', vendedor: 'Falabella', nombre: '50Q4SV', cmr: 0, internet: 234990 },
    { sku: '152164053', pid: '152164052', vendedor: 'Hisense', nombre: '50Q4SV', cmr: 219990, internet: 229990 },
    { sku: '80748819', pid: '80748819', vendedor: 'Falabella', nombre: '75QD68SG', cmr: 0, internet: 579990 },
    { sku: '999', pid: '999', vendedor: 'Hisense', nombre: 'SMART TV 70 70A6Q', cmr: 0, internet: 399990 }
  ];
  const res = comparar(products, pub);
  assert.deepEqual(res.cambios.map(c => [c.modelo, c.oferta, c.ahora]), [['50Q4SV', 'Hisense', [229990, 219990]], ['75QD68SG', 'Falabella', [579990, null]]]);
  assert.deepEqual(res.ausentes, [{ id: '80151532', modelo: '55Q6QV' }]);
  assert.deepEqual(res.nuevos.map(n => n.modelo), ['70A6Q']);
  const sql = sqlCambios(res, '2026-12-06 07:17');
  assert.match(sql, /precio_internet = 579990, precio_cmr = NULL/);
  assert.match(sql, /'\{h,pi\}', '229990'::jsonb/);
  assert.match(resumen(res, '2026-12-06 07:17'), /\$599\.990 → \*\*\$579\.990\*\*/);
});

test('no aplica cambios de más del 50 % (posible error de lectura)', async () => {
  const { separarDudosos } = await import('../scripts/falabella-lib.mjs');
  const { ok, dudosos } = separarDudosos([
    { modelo: 'A', antes: [349990, null], ahora: [329990, null] },
    { modelo: 'B', antes: [1199990, null], ahora: [119990, null] },
    { modelo: 'C', antes: [null, null], ahora: [99990, null] }
  ]);
  assert.deepEqual(ok.map(x => x.modelo), ['A', 'C']);
  assert.deepEqual(dudosos.map(x => x.modelo), ['B']);
});
