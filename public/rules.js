// Reglas de negocio compartidas entre la app (navegador), la API y las pruebas.

export const CUP = 0.1;          // cupón: 10 % por unidad
export const CUPMAX = 50000;     // tope del cupón por unidad
export const TIPOS = ['Kiosco', 'Boleta', 'F12'];
export const VEND = ['Brandon', 'Barbara', 'Nicolas', 'Nicole'];

/** Descuento CMR por unidad: solo si se paga con CMR y el precio CMR del modelo es menor que el precio de venta. */
export const cmrDesc = (p, pc) => (pc > 0 && pc < p ? p - pc : 0);

/**
 * Totales de una venta. Primero el descuento CMR (si se marcó y el modelo lo tiene), luego el cupón,
 * que se aplica a cada unidad sobre el precio ya rebajado, con tope por unidad.
 */
export function saleCalc({ q, p, cup, cmr, pc }) {
  q = Math.max(0, Math.floor(Number(q) || 0));
  p = Math.max(0, Math.round(Number(p) || 0));
  const dc = cmr ? cmrDesc(p, Math.round(Number(pc) || 0)) : 0;
  const pu = p - dc;
  const du = cup ? Math.min(Math.round(pu * CUP), CUPMAX) : 0;
  const sub = q * p, dcmr = q * dc, descu = q * (dc + du);
  return { q, p, dc, pu, du, sub, dcmr, descu, tot: sub - descu };
}

/** Unidades que una venta descuenta del stock de tienda: solo Boleta, y nunca bajo 0. */
export function dedFor(tipo, q, stock) {
  return tipo === 'Boleta' ? Math.max(0, Math.min(q, stock)) : 0;
}

/** Meta con fecha de corte: además de la meta del mes, se sigue cuánto se lleva hasta este día (aparte de la meta mensual). */
export const CORTES = { '2026-12': 23 };

export const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };

/**
 * Semanas del mes (lunes a domingo, recortadas al mes) con su meta.
 * La meta se reparte en partes iguales; al cerrar una semana, lo que sobró o faltó
 * se reparte entre las semanas que quedan. Las semanas futuras comparten la meta de la semana actual.
 * sales: [{f:'YYYY-MM-DD', tot, q}] del mes · today: 'YYYY-MM-DD'
 * last: último día que cuenta (por defecto, fin de mes). Sirve para la meta con fecha de corte.
 */
export function weeksOf(ym, sales, meta, today, last) {
  const n = Math.min(last || daysIn(ym), daysIn(ym)), [y, m] = ym.split('-').map(Number), W = [];
  let cur = null;
  for (let d = 1; d <= n; d++) {
    const dow = new Date(y, m - 1, d).getDay();
    if (!cur || dow === 1) { cur = { a: d, b: d }; W.push(cur); }
    cur.b = d;
  }
  const N = W.length, cm = today.slice(0, 7), td = cm === ym ? +today.slice(8) : 0;
  const ci = ym < cm || td > n ? N : ym > cm ? 0 : W.findIndex(w => td >= w.a && td <= w.b);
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

// ── Código de barras EAN-13 (código largo de caja) ──
// Acepta 13 dígitos (EAN-13) o 12 (UPC-A, se le antepone un 0). Devuelve el código de 13 dígitos o null si no es válido.
export function eanNorm(code) {
  const d = String(code || '').replace(/\D/g, '');
  const c = d.length === 12 ? '0' + d : d;
  if (c.length !== 13) return null;
  const sum = [...c.slice(0, 12)].reduce((s, x, i) => s + Number(x) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(c[12]) ? c : null;
}

const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const G = L.map(p => [...p].map(b => b === '1' ? '0' : '1').reverse().join(''));
const R = L.map(p => [...p].map(b => b === '1' ? '0' : '1').join(''));
const PAR = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];

// Patrón de 95 módulos (1 = barra) de un EAN-13 válido.
export function ean13Bits(code) {
  const c = eanNorm(code); if (!c) return null;
  const p = PAR[c[0]];
  let s = '101';
  for (let i = 1; i <= 6; i++) s += (p[i - 1] === 'L' ? L : G)[c[i]];
  s += '01010';
  for (let i = 7; i <= 12; i++) s += R[c[i]];
  return s + '101';
}

// SVG listo para escanear desde la pantalla: barras negras sobre blanco, con zona de silencio y los dígitos debajo.
export function ean13Svg(code) {
  const bits = ean13Bits(code); if (!bits) return '';
  const c = eanNorm(code), q = 11, w = 95 + q * 2, h = 70, guard = new Set([0,1,2,45,46,47,48,49,92,93,94]);
  let bars = '';
  for (let i = 0; i < 95; i++) if (bits[i] === '1') {
    let j = i; while (j + 1 < 95 && bits[j + 1] === '1' && guard.has(j + 1) === guard.has(i)) j++;
    bars += `<rect x="${q + i}" y="2" width="${j - i + 1}" height="${guard.has(i) ? h - 4 : h - 12}"/>`; i = j;
  }
  const t = (x, s, a = 'middle') => `<text x="${x}" y="${h + 1}" text-anchor="${a}">${s}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h + 3}" role="img" aria-label="Código de barras ${c}" shape-rendering="crispEdges">`
    + `<rect width="${w}" height="${h + 3}" fill="#fff"/><g fill="#000">${bars}</g>`
    + `<g font-family="monospace" font-size="9" fill="#000">${t(q - 2, c[0], 'end')}${t(q + 3 + 21, c.slice(1, 7))}${t(q + 50 + 21, c.slice(7))}</g></svg>`;
}
