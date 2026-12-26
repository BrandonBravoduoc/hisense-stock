// Stock · Precios: todos los modelos en una lista para cambiar el precio tienda de corrido y guardar de una vez.
// Internet y CMR se muestran sin editar: los actualiza solo la revisión de Falabella (2 veces al día).
import * as C from './core.js';
const { $, esc, money, byId, groups } = C;

function draw() {
  const S = C.S, t = $('q').value.trim().toLowerCase();
  const fa = (S.info || {}).precios_falabella_al, sp = S.items.filter(x => !x.web && !x.precio).length;
  $('psub').textContent = `Precio tienda editable · Internet y CMR se actualizan solos desde Falabella${fa ? ' (al ' + fa.slice(8, 10) + '/' + fa.slice(5, 7) + ' ' + fa.slice(11, 16) + ')' : ''}.${sp ? ' ' + sp + ' sin precio tienda.' : ''}`;
  const n = C.pending(); $('save').hidden = !n; $('pend').textContent = n === 1 ? '1 cambio' : n + ' cambios';
  if ($('prices').contains(document.activeElement)) return; // no redibujar mientras se escribe
  const xs = S.items.filter(it => !it.web && (!t || (it.modelo + ' ' + it.codigo + ' ' + (it.ean || '')).toLowerCase().includes(t)));
  const g = groups(xs);
  $('prices').innerHTML = g.length ? '<div class="prh"><span>MODELO · INTERNET Y CMR</span><span style="text-align:right">PRECIO TIENDA</span></div>' + g.map(x => `<div class="prg">${esc(x.k)}</div>` + x.l.map(it => {
    const b = byId(C.saved, it.id), ed = b && (b.precio || 0) !== (it.precio || 0);
    return `<div class="prow${ed ? ' ed' : ''}"><div><b>${esc(it.modelo)}</b>${ed ? '<span class="edt">EDITADO</span>' : ''}<div class="sub">Int. ${it.pi ? money(it.pi) : '—'}${it.pc ? ` · <span class="c">CMR ${money(it.pc)}</span>` : ''}</div></div>
     <label class="pin"><span>$</span><input type="number" min="0" inputmode="numeric" data-pr="${esc(it.id)}" value="${it.precio || ''}" placeholder="—" aria-label="Precio tienda de ${esc(it.modelo)}"></label></div>`;
  }).join('')).join('') : '<div class="empty">Ningún modelo coincide.</div>';
}
export function mount() {
  $('prices').addEventListener('change', e => { const id = e.target.dataset.pr; if (!id) return; byId(C.S, id).precio = Math.max(0, Math.round(Number(e.target.value) || 0)); e.target.blur(); C.render(); });
  $('prices').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.pr) { e.preventDefault(); const ins = [...$('prices').querySelectorAll('input')], i = ins.indexOf(e.target); e.target.dispatchEvent(new Event('change', { bubbles: true })); const nx = $('prices').querySelectorAll('input')[i + 1]; if (nx) nx.focus(); } });
  $('q').addEventListener('input', () => C.render());
  $('disc').addEventListener('click', () => C.discard());
  $('go').addEventListener('click', () => C.commit(null, 'Cambio de precios'));
  return draw;
}
