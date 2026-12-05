// Reglas de negocio compartidas entre la app (navegador), la API y las pruebas.

export const CUP = 0.1;          // cupón: 10 % por unidad
export const CUPMAX = 50000;     // tope del cupón por unidad
export const TIPOS = ['Kiosco', 'Boleta', 'F12'];
export const VEND = ['Brandon', 'Barbara', 'Nicolas', 'Vania'];

/** Totales de una venta. El cupón se aplica a cada unidad por separado, con tope por unidad. */
export function saleCalc({ q, p, cup }) {
  q = Math.max(0, Math.floor(Number(q) || 0));
  p = Math.max(0, Math.round(Number(p) || 0));
  const du = cup ? Math.min(Math.round(p * CUP), CUPMAX) : 0;
  const sub = q * p, descu = q * du;
  return { q, p, du, sub, descu, tot: sub - descu };
}

/** Unidades que una venta descuenta del stock de tienda: solo Boleta, y nunca bajo 0. */
export function dedFor(tipo, q, stock) {
  return tipo === 'Boleta' ? Math.max(0, Math.min(q, stock)) : 0;
}

export const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };

/**
 * Semanas del mes (lunes a domingo, recortadas al mes) con su meta.
 * La meta se reparte en partes iguales; al cerrar una semana, lo que sobró o faltó
 * se reparte entre las semanas que quedan. Las semanas futuras comparten la meta de la semana actual.
 * sales: [{f:'YYYY-MM-DD', tot, q}] del mes · today: 'YYYY-MM-DD'
 */
export function weeksOf(ym, sales, meta, today) {
  const n = daysIn(ym), [y, m] = ym.split('-').map(Number), W = [];
  let cur = null;
  for (let d = 1; d <= n; d++) {
    const dow = new Date(y, m - 1, d).getDay();
    if (!cur || dow === 1) { cur = { a: d, b: d }; W.push(cur); }
    cur.b = d;
  }
  const N = W.length, cm = today.slice(0, 7), td = cm === ym ? +today.slice(8) : 0;
  const ci = ym < cm ? N : ym > cm ? 0 : W.findIndex(w => td >= w.a && td <= w.b);
  const R = W.map((w, i) => {
    const inW = sales.filter(v => { const d = +v.f.slice(8); return v.f.slice(0, 7) === ym && d >= w.a && d <= w.b; });
    return { i: i + 1, a: w.a, b: w.b, tot: inW.reduce((s, v) => s + v.tot, 0), q: inW.reduce((s, v) => s + v.q, 0), now: i === ci && ym === cm, past: i < ci };
  });
  let before = 0;
  R.forEach((r, i) => {
    if (i <= ci || ci >= N) r.g = meta ? Math.max(0, meta - before) / (N - i) : 0;
    else r.g = R[ci] ? R[ci].g : (meta ? Math.max(0, meta - before) / (N - ci) : 0);
    if (i < ci) before += r.tot;
  });
  return R;
}
