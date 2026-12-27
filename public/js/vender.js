// Vender: registrar una venta. Solo Boleta descuenta stock de tienda; el servidor recalcula los montos.
import * as C from './core.js';
const { $, esc, money, today, dLabel, disp, byId, groups, R, uid, store } = C;

export function mount() {
  const fs = $('sale');
  const msg = (t, k) => { $('smsg').textContent = t; $('smsg').className = 'fmsg ' + (k || ''); };
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  function setDate() {
    const t = today(); fs.elements.f.value = t;
    if (fs.elements.late.checked) { const fl = fs.elements.fl.value; $('fdate').textContent = fl ? 'Venta del ' + dLabel(fl) : 'Elige la fecha de la venta'; }
    else $('fdate').textContent = dLabel(t).replace(/^./, c => c.toUpperCase()) + ' ' + t.slice(0, 4);
  }
  function lateRange() { const n = new Date(), y = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1); return { min: today().slice(0, 8) + '01', max: ymd(y) }; }
  function setLate(on) {
    const r = lateRange(); if (on && r.max < r.min) { fs.elements.late.checked = false; msg('Hoy es el primer día del mes: no hay días anteriores de este mes.', 'e'); on = false; }
    $('lated').hidden = !on; const fl = fs.elements.fl; fl.min = r.min; fl.max = r.max;
    if (on) { if (!fl.value || fl.value < r.min || fl.value > r.max) fl.value = r.max; fl.focus(); } else fl.value = '';
    setDate();
  }
  $('tipos').innerHTML = R.TIPOS.map(k => `<label><input type="radio" name="tipo" value="${k}"><span>${k}</span></label>`).join('');
  $('vends').innerHTML = R.VEND.map(k => `<label><input type="radio" name="vend" value="${k}"><span>${k}</span></label>`).join('');
  { const lv = store.get('sh-vend', ''); const r = fs.querySelector(`input[name=vend][value="${lv}"]`); if (r) r.checked = true; }

  const cmrPc = () => { const it = byId(C.S, fs.elements.iid.value); return it && it.pc || 0; };
  function cmrUI() {
    const it = byId(C.S, fs.elements.iid.value), p = Math.round(Number(fs.elements.p.value) || 0), pc = cmrPc(), ok = !!it && R.cmrDesc(p, pc) > 0, b = fs.elements.cmr;
    b.disabled = !ok; if (!ok) b.checked = false; $('cmrl').classList.toggle('off', !ok);
    $('cmrh').textContent = !it ? 'Elige un modelo' : ok ? `Precio CMR ${money(pc)} (−${money(p - pc)} por unidad)` : pc ? 'El precio CMR no es menor que el precio de venta' : 'Este modelo no tiene descuento CMR';
  }
  function calc() { cmrUI(); return R.saleCalc({ q: fs.elements.q.value, p: fs.elements.p.value, cup: fs.elements.cup.checked, cmr: fs.elements.cmr.checked, pc: cmrPc() }); }
  function stockLine(c) {
    const it = byId(C.S, fs.elements.iid.value); if (!it || it.web) return '';
    const d = disp(it), tipo = (fs.querySelector('input[name=tipo]:checked') || {}).value, falta = tipo === 'Boleta' && c.q > d;
    return `<span class="${falta ? 'sw' : 'sub'}">Para venta en tienda${falta ? (d ? ' (solo quedan ' + d + ')' : ' (no quedan)') : ''}</span><span class="n ${falta ? 'sw' : 'sub'}">${d}</span>`;
  }
  function calcT() {
    const c = calc(), it = byId(C.S, fs.elements.iid.value);
    $('brk').innerHTML = `<span>Subtotal (${c.q} × ${money(c.p)})</span><span class="n">${money(c.sub)}</span>${c.dcmr ? `<span class="d">Descuento CMR (${c.q} × ${money(c.dc)})</span><span class="n d">−${money(c.dcmr)}</span>` : ''}${fs.elements.cup.checked ? `<span class="d">Cupón (${c.q} × ${money(c.du)}${c.du === R.CUPMAX ? ', tope' : ''})</span><span class="n d">−${money(c.descu - c.dcmr)}</span>` : ''}<b>Total</b><b class="n">${money(c.tot)}</b>${stockLine(c)}`;
    $('htot').textContent = money(c.tot);
    const pn = $('pnote'), ph = !it || !it.precio ? '' : c.p !== it.precio ? `<span class="pe">Precio cambiado para esta venta</span> · tienda ${money(it.precio)} · <button type="button" class="lnk" id="preset">Usar precio tienda</button>` : `Precio tienda${it.pi ? ` · internet ${money(it.pi)}` : ''}. Puedes cambiarlo solo para esta venta.`;
    if (pn.innerHTML !== ph) pn.innerHTML = ph; // no reemplazar el botón mientras se toca
    $('hbk').textContent = it ? `${c.q} × ${money(c.p)}${c.dcmr ? ' · CMR −' + money(c.dcmr) : ''}${fs.elements.cup.checked ? ' · cupón −' + money(c.descu - c.dcmr) : ''} · ${it.modelo}` : 'Elige un modelo para empezar';
  }
  function loadPrice() {
    const it = byId(C.S, fs.elements.iid.value), p = fs.elements.p;
    if (!it) { p.value = ''; p.placeholder = 'Elige un modelo'; }
    else if (it.precio) { p.value = it.precio; }
    else { p.value = ''; p.placeholder = 'Escribe el precio'; msg('Este modelo no tiene precio tienda: escríbelo aquí o fíjalo en Stock › Precios.'); p.focus(); }
    calcT();
  }
  let firstDraw = true;
  function draw() {
    const cv = fs.elements.iid.value;
    const opt = it => `<option value="${esc(it.id)}" ${it.id === cv ? 'selected' : ''}>${esc(it.modelo)} · ${it.web ? 'solo internet' : disp(it) > 0 ? disp(it) + ' en stock' : 'sin stock en tienda'}${it.precio ? ' · ' + money(it.precio) : ''}</option>`;
    // Por sección: primero los modelos de la tienda y después los que se venden solo por internet (cada modelo una sola vez).
    const sec = (xs, pre) => groups(xs).map(g => `<optgroup label="${pre}${esc(g.k)}">${g.l.map(opt).join('')}</optgroup>`).join('');
    fs.elements.iid.innerHTML = '<option value="">Elige un modelo</option>' + sec(C.S.items.filter(x => !x.web), 'Tienda · ') + sec(C.S.items.filter(x => x.web), 'Solo internet · ');
    if (firstDraw) { firstDraw = false; loadPrice(); } else calcT();
  }

  fs.elements.iid.addEventListener('change', () => { msg(''); loadPrice(); });
  $('iq').addEventListener('input', e => {
    const v = e.target.value.trim().toLowerCase(); if (!v) return;
    const ex = C.S.items.find(it => [it.codigo, it.ean, it.h && it.h.sku].filter(Boolean).some(c => String(c).toLowerCase() === v));
    const ps = ex ? [ex] : C.S.items.filter(it => (it.modelo + ' ' + it.codigo + ' ' + (it.ean || '') + ' ' + (it.h && it.h.sku || '')).toLowerCase().includes(v));
    if (ps.length === 1) { fs.elements.iid.value = ps[0].id; loadPrice(); msg(`Producto: ${ps[0].modelo}` + (ex ? ' (por código)' : ''), 'k'); }
    else msg(ps.length ? `${ps.length} productos coinciden; sigue escribiendo o elige en la lista.` : 'Ningún producto con ese código.', ps.length ? '' : 'e');
  });
  $('qd').addEventListener('click', () => { fs.elements.q.value = Math.max(1, (Number(fs.elements.q.value) || 1) - 1); calcT(); });
  $('qi').addEventListener('click', () => { fs.elements.q.value = (Number(fs.elements.q.value) || 0) + 1; calcT(); });
  fs.elements.late.addEventListener('change', e => setLate(e.target.checked)); fs.elements.fl.addEventListener('change', setDate);
  // El precio se edita directo en el campo; si difiere del precio tienda se avisa y se puede volver a él.
  $('pnote').addEventListener('click', e => { if (e.target.id !== 'preset') return; const it = byId(C.S, fs.elements.iid.value); if (it) { fs.elements.p.value = it.precio; calcT(); } });
  fs.elements.p.addEventListener('focus', e => e.target.select());
  fs.addEventListener('input', calcT); fs.addEventListener('change', calcT);
  fs.addEventListener('focusin', () => C.freshen()); // stock fresco al vender
  $('sclr').addEventListener('click', () => {
    fs.elements.iid.value = ''; $('iq').value = ''; fs.elements.q.value = 1; fs.elements.n.value = ''; fs.elements.cup.checked = false; fs.elements.cmr.checked = false;
    fs.querySelectorAll('input[name=tipo],input[name=vend]').forEach(r => r.checked = false); fs.elements.late.checked = false; setLate(false); loadPrice(); msg('Formulario limpio.');
  });
  fs.addEventListener('submit', e => {
    e.preventDefault(); setDate();
    if (fs.elements.late.checked) { const r = lateRange(), fl = fs.elements.fl.value; if (!fl || fl < r.min || fl > r.max) return msg(`Elige una fecha entre el ${dLabel(r.min)} y el ${dLabel(r.max)}.`, 'e'); fs.elements.f.value = fl; }
    const it = byId(C.S, fs.elements.iid.value), c = calc(), fd = fs.elements.f.value, tipo = (fs.querySelector('input[name=tipo]:checked') || {}).value, vend = (fs.querySelector('input[name=vend]:checked') || {}).value;
    if (!it) return msg('Elige un modelo.', 'e'); if (c.q < 1) return msg('La cantidad debe ser al menos 1.', 'e');
    if (!tipo) return msg('Elige el tipo de venta: Kiosco, Boleta o F12.', 'e'); if (!vend) return msg('Elige el vendedor.', 'e');
    if (c.p <= 0) return msg('Escribe el precio unitario.', 'e'); if (!/^\d{4}-\d{2}-\d{2}$/.test(fd)) return msg('Revisa la fecha.', 'e');
    const sid = uid(), op = { id: uid(), type: 'sale.create', sale: { id: sid, fecha: fd, product_id: it.id, q: c.q, p: c.p, cup: fs.elements.cup.checked, cmr: fs.elements.cmr.checked, tipo, vend, late: fs.elements.late.checked, nota: fs.elements.n.value.trim() } };
    store.set('sh-vend', vend);
    C.commit([op]);
    const v = C.saved.sales.find(z => z.id === sid) || { q: c.q, tot: c.tot, ded: 0, late: op.sale.late, f: fd };
    fs.elements.late.checked = false; setLate(false); fs.elements.q.value = 1; fs.elements.n.value = ''; $('iq').value = ''; fs.elements.cup.checked = false; fs.elements.cmr.checked = false;
    fs.querySelectorAll('input[name=tipo]').forEach(r => r.checked = false); loadPrice();
    msg(`Venta registrada: ${v.q} × ${it.modelo} por ${money(v.tot)} (${tipo}, ${vend})${v.late ? ', con fecha ' + dLabel(v.f) : ''}.` + (tipo === 'Boleta' ? (v.ded ? (v.ded === 1 ? ' Se descontó 1 unidad del stock de tienda.' : ` Se descontaron ${v.ded} unidades del stock de tienda.`) : ' No había stock en tienda para descontar.') : ' No descuenta stock de tienda.') + (navigator.onLine ? '' : ' Sin conexión: se enviará al volver la señal.'), 'k');
  });
  setDate(); const tick = setInterval(setDate, 60000), vis = () => { if (!document.hidden) setDate(); }; document.addEventListener('visibilitychange', vis);
  C.onLeave(() => { clearInterval(tick); document.removeEventListener('visibilitychange', vis); });
  return draw;
}
