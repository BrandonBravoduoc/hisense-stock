import test from 'node:test';
import assert from 'node:assert/strict';
import { saleCalc, dedFor, weeksOf } from '../public/rules.js';

test('cupón: 10 % por unidad', () => {
  assert.deepEqual(saleCalc({ q: 2, p: 149990, cup: true }), { q: 2, p: 149990, dc: 0, pu: 149990, du: 14999, sub: 299980, dcmr: 0, descu: 29998, tot: 269982 });
});
test('cupón: tope de $50.000 por unidad', () => {
  const k = saleCalc({ q: 2, p: 579990, cup: true });
  assert.equal(k.du, 50000); assert.equal(k.tot, 1159980 - 100000);
});
test('sin cupón no hay descuento', () => { assert.equal(saleCalc({ q: 3, p: 1000, cup: false }).tot, 3000); });
test('solo Boleta descuenta stock y nunca bajo 0', () => {
  assert.equal(dedFor('Boleta', 2, 5), 2);
  assert.equal(dedFor('Boleta', 3, 1), 1);
  assert.equal(dedFor('Boleta', 1, 0), 0);
  assert.equal(dedFor('Kiosco', 2, 5), 0);
  assert.equal(dedFor('F12', 2, 5), 0);
});
test('diciembre 2026 tiene 5 semanas de lunes a domingo', () => {
  const w = weeksOf('2026-12', [], 8000000, '2026-12-04');
  assert.deepEqual(w.map(x => [x.a, x.b]), [[1, 6], [7, 13], [14, 20], [21, 27], [28, 31]]);
  assert.ok(w.every(x => x.g === 1600000));
  assert.ok(w[0].now);
});
test('meta semanal: al cerrar la semana se reparte lo que faltó', () => {
  const sales = [{ f: '2026-12-02', tot: 1000000, q: 1 }];
  const w = weeksOf('2026-12', sales, 8000000, '2026-12-08');
  assert.equal(w[0].g, 1600000);            // semana 1 cerrada
  assert.equal(w[1].g, 7000000 / 4);         // faltan 7.000.000 en 4 semanas
  assert.equal(w[4].g, 7000000 / 4);
});
test('meses distintos no se mezclan', () => {
  const w = weeksOf('2026-12', [{ f: '2026-11-30', tot: 999, q: 1 }], 0, '2026-12-04');
  assert.equal(w.reduce((s, x) => s + x.tot, 0), 0);
});

test('código largo EAN-13: valida dígito verificador y dibuja 95 módulos', async () => {
  const { eanNorm, ean13Bits, ean13Svg } = await import('../public/rules.js');
  assert.equal(eanNorm('6942351427140'), '6942351427140');
  assert.equal(eanNorm('694235142714'), null);          // falta un dígito
  assert.equal(eanNorm('6942351427141'), null);         // verificador malo
  assert.equal(eanNorm('036000291452'), '0036000291452'); // UPC-A
  assert.equal(ean13Bits('4006381333931').length, 95);
  assert.match(ean13Svg('6942351427140'), /^<svg/);
  assert.equal(ean13Svg('123'), '');
});

test('descuento CMR: solo si se marca y el modelo tiene precio CMR menor; el cupón va sobre el precio rebajado', async () => {
  const { saleCalc } = await import('../public/rules.js');
  assert.deepEqual(saleCalc({ q: 2, p: 349990, cmr: true, pc: 344990 }).tot, 2 * 344990);
  assert.equal(saleCalc({ q: 1, p: 349990, cmr: false, pc: 344990 }).tot, 349990);   // no marcado
  assert.equal(saleCalc({ q: 1, p: 349990, cmr: true, pc: 0 }).tot, 349990);         // modelo sin CMR
  assert.equal(saleCalc({ q: 1, p: 299990, cmr: true, pc: 344990 }).tot, 299990);    // CMR más caro: no aplica
  const k = saleCalc({ q: 1, p: 349990, cmr: true, pc: 344990, cup: true });
  assert.deepEqual([k.dcmr, k.du, k.tot], [5000, 34499, 344990 - 34499]);
});

test('meta con fecha de corte: semanas hasta el 23 de diciembre', () => {
  const sales = [{ f: '2026-12-03', tot: 1000000, q: 1 }, { f: '2026-12-10', tot: 2000000, q: 2 }, { f: '2026-12-24', tot: 9000000, q: 9 }];
  const w = weeksOf('2026-12', sales, 8000000, '2026-12-13', 23);
  assert.deepEqual(w.map(x => [x.a, x.b]), [[1, 6], [7, 13], [14, 20], [21, 23]]);
  assert.equal(w.reduce((s, x) => s + x.tot, 0), 3000000); // la venta del 24 no cuenta
  assert.equal(w[0].g, 2000000);                            // 8 M / 4 semanas
  assert.equal(w[1].now, true);
  assert.equal(w[1].g, 7000000 / 3);                        // arrastre: faltan 7 M en 3 semanas
  const desp = weeksOf('2026-12', sales, 8000000, '2026-12-28', 23);
  assert.ok(desp.every(x => x.past && !x.now));              // pasado el corte, todas cerradas
  assert.deepEqual(weeksOf('2026-12', sales, 8000000, '2026-12-13').map(x => x.b).at(-1), 31); // la meta mensual no cambia
});
