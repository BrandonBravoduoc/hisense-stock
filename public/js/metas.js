// Metas: meta del mes (editable), reparto por semana con arrastre y meta con fecha de corte (aparte de la mensual).
import * as C from './core.js';
const { $, esc, money, pct, today, ymLabel, salesOf, sumT, sumQ, weeksOf, months, R } = C;

let sel = today().slice(0, 7), mmsg = '', mok = true;

const wrow = w => { const p = w.g ? Math.min(100, w.tot / w.g * 100) : 0; return `<div class="wkr${w.now ? ' now' : ''}"><div class="t"><span><b>Semana ${w.i}</b> <span class="sub">${w.lab}</span>${w.now ? '<span class="now-t">ACTUAL</span>' : ''}</span><span class="num"><b>${money(w.tot)}</b> <span class="sub">${w.g ? '/ ' + money(w.g) : '· sin meta'}</span></span></div>${w.g ? `<div class="prog"><i class="${w.tot >= w.g ? 'ok' : ''}" style="width:${p}%"></i></div>` : ''}</div>`; };

function draw() {
  const ms = months(); if (!ms.includes(sel)) sel = ms[0];
  const td = today(), cm = td.slice(0, 7), meta = C.S.metas[sel] || 0, vs = salesOf(sel), T = sumT(vs), p = meta ? Math.min(100, T / meta * 100) : 0;
  $('fecha').textContent = ymLabel(sel);
  const mes = $('mes'); mes.innerHTML = ms.map(m => `<option value="${m}" ${m === sel ? 'selected' : ''}>${ymLabel(m)}</option>`).join('');
  $('hsum').innerHTML = `<div style="display:flex;flex-direction:column;gap:8px"><div class="hd-top" style="align-items:flex-end"><div><div class="lab">Vendido del mes</div><div class="big num">${money(T)}</div></div><b style="font-size:22px" class="num">${meta ? pct(T, meta) : ''}</b></div>
    <div class="prog"><i style="width:${p}%"></i></div><span class="lab">${meta ? 'Meta ' + money(meta) + ' · ' + (T >= meta ? 'cumplida, ' + money(T - meta) + ' sobre la meta' : 'faltan ' + money(meta - T)) : 'Sin meta cargada para este mes'} · ${sumQ(vs)} u.</span></div>`;
  const edited = (C.S.metas[sel] || 0) !== (C.saved.metas[sel] || 0);
  const cd = R.CORTES[sel];
  let corte = '';
  if (cd) {
    const W = weeksOf(sel, cd), Tc = W.reduce((s, w) => s + w.tot, 0), dl = sel === cm ? Math.max(0, cd - +td.slice(8) + 1) : sel > cm ? cd : 0, lab = cd + ' de ' + ymLabel(sel).split(' ')[0].toLowerCase();
    corte = `<div class="card"><div class="ch"><h2>Meta al ${esc(lab)}</h2><b class="num" style="color:var(--td)">${meta ? pct(Tc, meta) : '—'}</b></div>
      <p class="sub" style="margin:0 0 6px">Aparte de la meta mensual: la misma meta, cumplida hasta el ${esc(lab)}. ${meta ? money(Tc) + ' de ' + money(meta) + (Tc >= meta ? ' · cumplida' : ' · faltan ' + money(meta - Tc)) + (dl ? ' · quedan ' + dl + (dl === 1 ? ' día' : ' días') : ' · plazo terminado') : 'Define la meta del mes para ver el avance.'}</p>
      ${W.map(wrow).join('')}</div>`;
  }
  const byV = R.VEND.map(v => [v, sumT(vs.filter(x => x.vend === v))]).concat(vs.some(x => !R.VEND.includes(x.vend)) ? [['Otros', sumT(vs.filter(x => !R.VEND.includes(x.vend)))]] : []);
  const inp = $('meta');
  const keep = inp && document.activeElement === inp ? inp.value : null;
  $('main').innerHTML = `<div class="card"><div class="mrow"><label class="fl">Meta de ${esc(ymLabel(sel).toLowerCase())} ($)<input class="inp num" id="meta" type="number" min="0" inputmode="numeric" placeholder="Ej: 10000000" value="${meta || ''}" style="${edited ? 'border-color:var(--t)' : ''}"></label><button class="btn dark" type="button" id="msave">Guardar</button></div>
    <p class="fmsg ${mok ? 'k' : 'e'}" role="status">${esc(mmsg)}</p></div>
   <div class="card"><div class="ch"><h2>Meta por semana</h2></div><p class="sub" style="margin:0 0 6px">La meta se reparte en partes iguales. Lo que una semana vende de más o de menos se reparte entre las que quedan.</p>${weeksOf(sel).map(wrow).join('')}</div>
   ${corte}
   <div class="card"><div class="ch"><h2>Por vendedor en el mes</h2></div>${byV.map(([v, t]) => `<div class="sumr"><span>${esc(v)}</span><b class="num">${money(t)}</b></div>`).join('')}</div>`;
  if (keep !== null) { const n = $('meta'); n.value = keep; n.focus(); }
}
export function mount() {
  const setMeta = () => { const v = Math.max(0, Math.round(Number($('meta').value) || 0)); if (v) C.S.metas[sel] = v; else delete C.S.metas[sel]; };
  $('main').addEventListener('change', e => { if (e.target.id === 'meta') setMeta(); });
  $('main').addEventListener('click', e => {
    if (e.target.id !== 'msave') return; setMeta(); const v = C.S.metas[sel] || 0;
    C.commit(null); mok = true; mmsg = v ? `Meta de ${ymLabel(sel).toLowerCase()} guardada: ${money(v)}.` : `Meta de ${ymLabel(sel).toLowerCase()} borrada.`; C.render();
  });
  $('mes').addEventListener('change', e => { sel = e.target.value; mmsg = ''; C.render(); });
  return draw;
}
