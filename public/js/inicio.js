// Inicio: resumen del día y del mes, avance de metas, stock y últimas ventas.
import { $, esc, money, pct, today, longDate, ymLabel, dLabel, salesOf, sumT, sumQ, weeksOf, disp, est, R } from './core.js';
import * as C from './core.js';

/** Escala de sobrecumplimiento sobre la meta mensual: 100 % (meta), 120 %, 130 % y 150 %. Se recalcula sola al cargar otra meta. */
const NIVELES = [1, 1.2, 1.3, 1.5], OBJETIVOS = [1.2, 1.3, 1.5];
let scOpen = C.store.get('sh-sc-open', false);
/**
 * Tarjeta de cumplimiento del mes, desplegable (un solo componente).
 * Cerrada: avance hacia la meta; cumplida la meta, avance hacia el objetivo en curso (120 % → 130 % → 150 %).
 * Abierta: además la escala completa (meta, 120, 130 y 150 %). Todo sale de la meta mensual, así que cambia al cargar otra.
 */
function cumplimiento(T, meta, dl, mesTxt) {
  if (!meta) return `<a class="card" href="/metas.html" style="display:block;text-decoration:none;color:inherit"><div class="ch"><h2>Meta de ${esc(mesTxt)}</h2><span class="sub">Sin meta</span></div><p class="sub" style="margin:0">Carga la meta en Metas para ver el cumplimiento y los objetivos de 120 %, 130 % y 150 %.</p></a>`;
  const r = T / meta, next = NIVELES.find(n => r < n), obj = OBJETIVOS.find(n => r < n), pctTxt = (r * 100).toFixed(1).replace('.', ',') + ' %';
  const dia = falta => dl > 0 ? ` · ${money(Math.ceil(falta / dl))} por día en ${dl} ${dl === 1 ? 'día' : 'días'}` : ' · mes terminado';
  let head;
  if (r < 1) {
    head = `<div class="sc-goal"><b class="num" style="color:var(--td)">${pctTxt}</b><span class="sub num">${money(T)} de ${money(meta)}</span></div>
     <div class="prog"><i style="width:${r * 100}%"></i></div>
     <p class="sub" style="margin:8px 0 0">Faltan <b class="num" style="color:var(--ink)">${money(meta - T)}</b>${dia(meta - T)}</p>`;
  } else if (obj) {
    const o = Math.round(meta * obj), po = Math.min(100, T / o * 100), prev = OBJETIVOS.filter(n => r >= n);
    head = `<div class="sc-obj"><span class="sc-tag ok">Meta cumplida · ${pctTxt}</span>${prev.length ? `<span class="sc-ok">${prev.map(n => Math.round(n * 100) + ' %').join(' y ')} logrado</span>` : ''}</div>
     <div class="sc-goal"><span><span class="sc-tag">Objetivo ${Math.round(obj * 100)} %</span></span><b class="num">${money(o)}</b></div>
     <div class="prog"><i style="width:${po}%"></i></div>
     <p class="sub" style="margin:8px 0 0">${money(T)} vendido · ${po.toFixed(0)} % del objetivo · faltan <b class="num" style="color:var(--ink)">${money(o - T)}</b>${dia(o - T)}</p>`;
  } else head = `<div class="sc-obj"><span class="sc-tag ok">150 % superado · ${pctTxt}</span></div><p class="sub" style="margin:0">Vendiste ${money(T)}. Lograste todos los objetivos del mes.</p>`;
  const tramos = [0, ...NIVELES], seg = 100 / NIVELES.length;
  let w = 100; for (let i = 0; i < NIVELES.length; i++) { if (r < tramos[i + 1]) { w = (i + (r - tramos[i]) / (tramos[i + 1] - tramos[i])) * seg; break; } }
  const rows = NIVELES.map(n => { const o = Math.round(meta * n), ok = T >= o, falta = o - T;
    return `<div class="sct${ok ? ' done' : ''}${n === next ? ' next' : ''}"><span class="lv">${Math.round(n * 100)} %</span><span class="sub num">${n === 1 ? 'Meta ' : ''}${money(o)}</span>
     <span class="r">${ok ? '<b>Logrado</b>' : `<b>Faltan ${money(falta)}</b>${dl > 0 ? `<small>${money(Math.ceil(falta / dl))} por día</small>` : ''}`}</span></div>`; }).join('');
  return `<details class="card sc"${scOpen ? ' open' : ''}><summary><div class="ch" style="margin:0 0 10px"><h2>Meta de ${esc(mesTxt)}</h2><span class="sc-pc num">${money(meta)}<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span></div>${head}</summary>
   <div class="sc-all"><h3 class="sc-h">Sobrecumplimiento</h3><div class="sc-bar" role="img" aria-label="Cumplimiento ${Math.round(r * 100)} % de la meta, escala hasta 150 %"><i class="${r >= 1 ? 'ok' : ''}" style="width:${w}%"></i>
    ${NIVELES.map((n, i) => `<span class="sc-mk${r >= n ? ' on' : ''}${i === NIVELES.length - 1 ? ' end' : ''}" style="left:calc(${(i + 1) * seg}% - 1px)"><span>${n === 1 ? 'Meta' : Math.round(n * 100) + ' %'}</span></span>`).join('')}</div>
   ${rows}<a class="lnk" href="/metas.html" style="display:inline-flex;align-items:center;margin-top:6px;text-decoration:none">Ver o cambiar la meta</a></div></details>`;
}

function draw() {
  const st = C.S, td = today(), cm = td.slice(0, 7), hoy = st.sales.filter(v => v.f === td), mes = salesOf(cm), meta = st.metas[cm] || 0;
  const T = sumT(mes), cw = weeksOf(cm).find(w => w.now);
  $('fecha').textContent = longDate();
  $('hstats').innerHTML = `<div class="stat"><span>Hoy</span><b class="num">${money(sumT(hoy))}</b><span>${hoy.length} ${hoy.length === 1 ? 'venta' : 'ventas'} · ${sumQ(hoy)} u.</span></div>
   <div class="stat w"><span>${esc(ymLabel(cm).split(' ')[0])}</span><b class="num">${money(T)}</b><span>${mes.length} ${mes.length === 1 ? 'venta' : 'ventas'} · ${sumQ(mes)} u.</span></div>`;
  const dl = R.daysIn(cm) - +td.slice(8) + 1;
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
   ${cumplimiento(T, meta, dl, ymLabel(cm).split(' ')[0].toLowerCase())}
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
