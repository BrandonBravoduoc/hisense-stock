// Historial: ventas de hoy, ventas por semana del mes elegido y totales por mes. Cada venta se puede anular (con confirmación).
import * as C from './core.js';
const { $, esc, money, today, longDate, dLabel, ymLabel, MESC, salesOf, sumT, sumQ, weeksOf, months, R, uid, store } = C;

let tab = ['hoy', 'semanas', 'meses'].includes(location.hash.slice(1)) ? location.hash.slice(1) : store.get('sh-htab', 'hoy');
let sel = today().slice(0, 7), undoArm = null;
const wkOpen = new Set();

const hora = v => v.at ? new Date(v.at).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
const row = (v, withDay) => `<div class="sale"><span class="h">${withDay ? +v.f.slice(8) + ' ' + MESC[+v.f.slice(5, 7) - 1] : esc(hora(v))}</span>
  <div class="m"><b>${esc(v.m)}${v.q > 1 ? ` <span class="sub">× ${v.q}</span>` : ''}</b><span class="sub">${esc(v.vend || '—')} · ${v.tipo ? `<span class="pill p-${esc(v.tipo)}">${esc(v.tipo)}</span>` : '—'}${v.cmr ? ' · CMR' : ''}${v.cup ? ' · cupón' : ''}${v.late ? ' · ingresada después' : ''}${v.n ? ' · ' + esc(v.n) : ''}</span></div>
  <div class="r"><b>${money(v.tot)}</b><button class="btn xs ${undoArm === v.id ? 'redf' : 'red'}" data-undo="${esc(v.id)}">${undoArm === v.id ? 'Confirmar' : 'Anular'}</button></div></div>`;
const split = (vs, key, keys) => { const o = {}; keys.forEach(k => o[k] = 0); vs.forEach(v => { const k = v[key] || 'Sin dato'; o[k] = (o[k] || 0) + v.tot; }); return Object.entries(o).filter(([k, v]) => keys.includes(k) || v); };
const lines = arr => arr.map(([k, v]) => `<div class="sumr"><span>${esc(k)}</span><b class="num">${money(v)}</b></div>`).join('');
const sortNew = a => [...a].sort((x, z) => z.f.localeCompare(x.f) || String(z.at || '').localeCompare(String(x.at || '')));

function draw() {
  $('fecha').textContent = longDate();
  document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tab));
  const td = today();
  if (tab === 'hoy') {
    const ds = sortNew(C.S.sales.filter(v => v.f === td));
    $('hsum').innerHTML = `<div class="hd-top" style="align-items:flex-end"><div><div class="lab">Vendido hoy</div><div class="big num">${money(sumT(ds))}</div></div><span class="lab">${ds.length} ${ds.length === 1 ? 'venta' : 'ventas'} · ${sumQ(ds)} u.</span></div>`;
    $('main').innerHTML = `<div class="card"><div class="ch"><h2>Ventas de hoy</h2><span class="sub">más reciente primero</span></div>${ds.length ? ds.map(v => row(v)).join('') : '<p class="sub">Aún no hay ventas hoy.</p>'}</div>
     <div class="card"><div class="ch"><h2>Por tipo de venta</h2></div>${lines(split(ds, 'tipo', R.TIPOS))}</div>
     <div class="card"><div class="ch"><h2>Por vendedor</h2></div>${lines(split(ds, 'vend', R.VEND))}</div>`;
  } else if (tab === 'semanas') {
    const ms = months(); if (!ms.includes(sel)) sel = ms[0];
    const W = weeksOf(sel), vs = salesOf(sel);
    $('hsum').innerHTML = `<div class="hd-top" style="align-items:flex-end"><div><div class="lab">Vendido en ${esc(ymLabel(sel).toLowerCase())}</div><div class="big num">${money(sumT(vs))}</div></div>
      <select class="mi" id="mes" aria-label="Mes">${ms.map(m => `<option value="${m}" ${m === sel ? 'selected' : ''}>${ymLabel(m)}</option>`).join('')}</select></div>`;
    $('main').innerHTML = `<div class="card">${W.map(w => {
      const ws = sortNew(vs.filter(v => { const d = +v.f.slice(8); return d >= w.a && d <= w.b; })), days = [...new Set(ws.map(v => v.f))], k = sel + '-' + w.i;
      return `<details class="wkd" data-wk="${k}" ${wkOpen.has(k) || (w.now && !wkOpen.size) ? 'open' : ''}><summary><span><b>Semana ${w.i}</b> <span class="sub">${w.lab}</span>${w.now ? ' <span class="pill p-Boleta">Actual</span>' : ''}</span><span style="text-align:right"><b class="num">${money(w.tot)}</b><span class="sub" style="display:block">${ws.length} ${ws.length === 1 ? "venta" : "ventas"}</span></span></summary>
       ${ws.length ? days.map(f => { const dv = ws.filter(v => v.f === f); return `<div class="dayh"><span>${dLabel(f)}</span><span>${money(sumT(dv))} · ${sumQ(dv)} u.</span></div>${dv.map(v => row(v)).join('')}`; }).join('') : '<p class="sub" style="margin:0 0 12px">Sin ventas esta semana.</p>'}</details>`;
    }).join('')}</div>`;
    $('mes').addEventListener('change', e => { sel = e.target.value; wkOpen.clear(); C.render(); });
  } else {
    const ms = months(), cm = td.slice(0, 7);
    $('hsum').innerHTML = `<div><div class="lab">Cada mes se cuenta por separado; los meses no se suman entre sí.</div></div>`;
    $('main').innerHTML = `<div class="card">${ms.map(m => { const a = salesOf(m), t = sumT(a), g = C.S.metas[m] || 0, p = g ? Math.round(t / g * 100) : 0;
      return `<div class="mrw"><div class="mrw-t"><b>${esc(ymLabel(m))}</b>${m === cm ? ' <span class="pill p-Boleta">Actual</span>' : ''}<div class="sub">${sumQ(a)} u. · ${a.length} ${a.length === 1 ? 'venta' : 'ventas'}</div></div>
       <div class="mrw-v"><b class="num">${money(t)}</b><div class="sub num">${g ? 'meta ' + money(g) : 'sin meta'}</div></div>
       ${g ? `<div class="mrw-p"><div class="prog"><i class="${p >= 100 ? 'ok' : ''}" style="width:${Math.min(100, p)}%"></i></div><b class="num ${p >= 100 ? 'okc' : ''}">${p} %</b></div>` : ''}</div>`; }).join('')}</div>`;
  }
}
export function mount() {
  document.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; store.set('sh-htab', tab); try { history.replaceState(null, '', '#' + tab); } catch (e) {} undoArm = null; C.render(); }));
  $('main').addEventListener('click', e => {
    const b = e.target.closest('[data-undo]'); if (!b) return; const id = b.dataset.undo;
    if (undoArm !== id) { undoArm = id; C.render(); return; }
    undoArm = null; C.commit([{ id: uid(), type: 'sale.void', sale_id: id }]);
  });
  $('main').addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.wk; if (!k) return; e.target.open ? wkOpen.add(k) : wkOpen.delete(k); }, true);
  return draw;
}
