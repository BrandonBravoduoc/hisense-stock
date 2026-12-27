// Inicio: resumen del día y del mes, avance de metas, stock y últimas ventas.
import { $, esc, money, pct, today, longDate, ymLabel, dLabel, salesOf, sumT, sumQ, weeksOf, disp, est, R } from './core.js';
import * as C from './core.js';

/** Escala de sobrecumplimiento sobre la meta mensual: 100 % (meta), 120 %, 130 % y 150 %. Se recalcula sola al cargar otra meta. */
const NIVELES = [1, 1.2, 1.3, 1.5], OBJETIVOS = [1.2, 1.3, 1.5];
let scOpen = C.store.get('sh-sc-open', false);
/**
 * Sobrecumplimiento, desplegable. Cerrado muestra solo el objetivo en curso: 120 %; al lograrlo pasa a 130 % y luego a 150 %.
 * Abierto muestra la escala completa (meta, 120, 130 y 150 %). Todo sale de la meta mensual, así que cambia al cargar otra meta.
 */
function sobre(T, meta, dl) {
  if (!meta) return `<div class="card"><div class="ch"><h2>Sobrecumplimiento</h2></div><p class="sub" style="margin:0">Carga la meta del mes en Metas para ver los objetivos de 120 %, 130 % y 150 %.</p></div>`;
  const r = T / meta, next = NIVELES.find(n => r < n), obj = OBJETIVOS.find(n => r < n);
  const tramos = [0, ...NIVELES], seg = 100 / NIVELES.length;
  let w = 100; for (let i = 0; i < NIVELES.length; i++) { if (r < tramos[i + 1]) { w = (i + (r - tramos[i]) / (tramos[i + 1] - tramos[i])) * seg; break; } }
  const rows = NIVELES.map(n => { const o = Math.round(meta * n), ok = T >= o, falta = o - T;
    return `<div class="sct${ok ? ' done' : ''}${n === next ? ' next' : ''}"><span class="lv">${Math.round(n * 100)} %</span><span class="sub num">${n === 1 ? 'Meta ' : ''}${money(o)}</span>
     <span class="r">${ok ? '<b>Logrado</b>' : `<b>Faltan ${money(falta)}</b>${dl > 0 ? `<small>${money(Math.ceil(falta / dl))} por día</small>` : ''}`}</span></div>`; }).join('');
  let head;
  if (obj) {
    const o = Math.round(meta * obj), falta = o - T, po = Math.min(100, T / o * 100), prev = OBJETIVOS.filter(n => r >= n);
    head = `<div class="sc-obj"><span class="sc-tag">Objetivo ${Math.round(obj * 100)} %</span>${prev.length ? `<span class="sc-ok">${prev.map(n => Math.round(n * 100) + ' %').join(' y ')} logrado</span>` : ''}</div>
     <div class="sc-goal"><b class="num">${money(o)}</b><span class="sub num">${money(T)} vendido · ${po.toFixed(0)} %</span></div>
     <div class="prog"><i style="width:${po}%"></i></div>
     <p class="sub" style="margin:8px 0 0">Faltan <b class="num" style="color:var(--ink)">${money(falta)}</b>${dl > 0 ? ` · ${money(Math.ceil(falta / dl))} por día en ${dl} ${dl === 1 ? 'día' : 'días'}` : ' · mes terminado'}</p>`;
  } else head = `<div class="sc-obj"><span class="sc-tag ok">150 % superado</span></div><p class="sub" style="margin:8px 0 0">Vendiste ${money(T)}: ${(r * 100).toFixed(1).replace('.', ',')} % de la meta. Lograste todos los objetivos.</p>`;
  return `<details class="card sc"${scOpen ? ' open' : ''}><summary><div class="ch" style="margin:0 0 8px"><h2>Sobrecumplimiento</h2><span class="sc-pc num" style="color:${r >= 1 ? 'var(--ok)' : 'var(--td)'}">${(r * 100).toFixed(1).replace('.', ',')} % de la meta<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span></div>${head}</summary>
   <div class="sc-all"><div class="sc-bar" role="img" aria-label="Cumplimiento ${Math.round(r * 100)} % de la meta, escala hasta 150 %"><i class="${r >= 1 ? 'ok' : ''}" style="width:${w}%"></i>
    ${NIVELES.map((n, i) => `<span class="sc-mk${r >= n ? ' on' : ''}${i === NIVELES.length - 1 ? ' end' : ''}" style="left:calc(${(i + 1) * seg}% - 1px)"><span>${n === 1 ? 'Meta' : Math.round(n * 100) + ' %'}</span></span>`).join('')}</div>
   ${rows}</div></details>`;
}

function draw() {
  const st = C.S, td = today(), cm = td.slice(0, 7), hoy = st.sales.filter(v => v.f === td), mes = salesOf(cm), meta = st.metas[cm] || 0;
  const T = sumT(mes), cw = weeksOf(cm).find(w => w.now);
  $('fecha').textContent = longDate();
  $('hstats').innerHTML = `<div class="stat"><span>Hoy</span><b class="num">${money(sumT(hoy))}</b><span>${hoy.length} ${hoy.length === 1 ? 'venta' : 'ventas'} · ${sumQ(hoy)} u.</span></div>
   <div class="stat w"><span>${esc(ymLabel(cm).split(' ')[0])}</span><b class="num">${money(T)}</b><span>${mes.length} ${mes.length === 1 ? 'venta' : 'ventas'} · ${sumQ(mes)} u.</span></div>`;
  const dl = R.daysIn(cm) - +td.slice(8) + 1, p = meta ? Math.min(100, T / meta * 100) : 0;
  const u = st.items.reduce((a, x) => a + disp(x), 0), lo = st.items.filter(x => est(x) === 'lo' || est(x) === 'no').length;
  const cd = R.CORTES[cm];
  let corte = '';
  if (cd && meta && +td.slice(8) <= cd) {
    const W = weeksOf(cm, cd), Tc = W.reduce((s, w) => s + w.tot, 0);
    corte = `<a class="card" href="/metas.html" style="display:block;text-decoration:none;color:inherit"><div class="ch"><h2>Meta al ${cd} de ${esc(ymLabel(cm).split(' ')[0].toLowerCase())}</h2><b class="num" style="color:var(--td)">${pct(Tc, meta)}</b></div>
     <div class="prog"><i style="width:${Math.min(100, Tc / meta * 100)}%"></i></div><p class="sub" style="margin:8px 0 0">${money(Tc)} de ${money(meta)} · quedan ${cd - +td.slice(8) + 1} días</p></a>`;
  }
  const last = [...st.sales].sort((a, b) => b.f.localeCompare(a.f) || String(b.at || '').localeCompare(String(a.at || ''))).slice(0, 5);
  const byV = R.VEND.map(v => [v, sumT(hoy.filter(x => x.vend === v))]);
  $('main').innerHTML = `
   <a class="card" href="/metas.html" style="display:block;text-decoration:none;color:inherit">
    <div class="ch"><h2>Meta de ${esc(ymLabel(cm).split(' ')[0].toLowerCase())}</h2><span class="sub num">${meta ? money(meta) : 'Sin meta'}</span></div>
    <div class="prog"><i class="${p >= 100 ? 'ok' : ''}" style="width:${p}%"></i></div>
    <div class="ch" style="margin:8px 0 0"><b class="num" style="color:var(--td)">${meta ? pct(T, meta) : '—'}</b><span class="sub">${meta ? (T >= meta ? 'Meta cumplida' : 'Faltan ' + money(meta - T) + ' · ' + dl + (dl === 1 ? ' día' : ' días')) : 'Carga la meta en Metas'}</span></div>
   </a>
   ${sobre(T, meta, dl)}
   ${corte}
   <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
    <div class="card" style="margin:0 0 12px"><span class="sub">Esta semana</span><div style="font-size:18px;font-weight:800" class="num">${money(cw ? cw.tot : 0)}</div><span class="sub">${cw && cw.g ? 'meta ' + money(cw.g) + ' · ' + Math.round(cw.tot / cw.g * 100) + ' %' : 'sin meta'}</span></div>
    <a class="card" href="/stock.html" style="margin:0 0 12px;display:block;text-decoration:none;color:inherit"><span class="sub">Stock para venta</span><div style="font-size:18px;font-weight:800" class="num">${u} u.</div><span class="sub" style="color:${lo ? 'var(--amb)' : 'var(--sub)'}">${lo ? lo + (lo === 1 ? ' modelo a reponer' : ' modelos a reponer') : 'Todo con stock'}</span></a>
   </div>
   <div class="card"><div class="ch"><h2>Hoy por vendedor</h2></div>
    ${byV.map(([v, t]) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--line);font-size:14px"><span>${esc(v)}</span><b class="num">${money(t)}</b></div>`).join('')}</div>
   <div class="card"><div class="ch"><h2>Últimas ventas</h2><a href="/historial.html">Ver historial</a></div>
    ${last.length ? last.map(v => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)"><div><b>${esc(v.m)}</b><div class="sub">${v.f === td ? 'Hoy' : dLabel(v.f)} · ${esc(v.vend || '—')} · ${esc(v.tipo || '—')}</div></div><b class="num">${money(v.tot)}</b></div>`).join('') : '<p class="sub">Aún no hay ventas.</p>'}</div>`;
}
export function mount() {
  $('main').addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('sc')) { scOpen = e.target.open; C.store.set('sh-sc-open', scOpen); } }, true);
  return draw;
}
