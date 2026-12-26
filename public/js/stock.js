// Stock · Inventario: modelos por tamaño, filtros, ajustes de stock y devolución, códigos y ficha.
import * as C from './core.js';
const { $, esc, money, disp, est, ESTX, isA, isP, byId, groups, R, uid, store } = C;

const FAL = id => 'https://www.falabella.com/falabella-cl/product/' + encodeURIComponent(id);
const tc = t => /Láser/.test(t) ? 'proy' : /Barra/.test(t) ? 'aud' : /RGB/.test(t) ? 'rgb' : /Mini LED/.test(t) ? 'mini' : /QLED/.test(t) ? 'qled' : 'led';
const FIELDS = [['Código', 'codigo'], ['Código largo', 'ean'], ['Tecnología', 'tec'], ['Iluminación', 'ilum'], ['Zonas de atenuación', 'zonas'], ['Resolución', 'res'], ['Refresco nativo', 'hz'], ['Sistema', 'so'], ['HDMI', 'hdmi'], ['Dolby Vision', 'dv'], ['Dolby Atmos', 'atmos'], ['Audio', 'audio'], ['Subwoofer', 'subw'], ['Devialet', 'devialet'], ['Procesador', 'proc'], ['Memoria RAM', 'ram'], ['Almacenamiento', 'rom'], ['Precio', 'precio'], ['Verificación', 'nota']];
const AFIELDS = [['Código', 'codigo'], ['Código largo', 'ean'], ['Tipo', 'tec'], ['Canales', 'canales'], ['Potencia', 'potencia'], ['Subwoofer', 'sub'], ['Audio', 'decod'], ['Conexiones', 'conex'], ['Bluetooth', 'bt'], ['Medidas de la barra', 'medidas'], ['Precio', 'precio'], ['Verificación', 'nota']];
const PFIELDS = [['Código', 'codigo'], ['Código largo', 'ean'], ['Producto', 'nombre'], ['Fuente de luz', 'tec'], ['Brillo', 'brillo'], ['Resolución', 'res'], ['Tamaño de imagen', 'tam'], ['HDR', 'hdr'], ['Audio', 'audio'], ['Zoom y ajuste', 'zoom'], ['Refresco', 'hz'], ['Batería', 'bat'], ['Sistema', 'so'], ['Conexiones', 'conex'], ['Peso', 'peso'], ['Precio', 'precio'], ['Verificación', 'nota']];
const FOf = it => isA(it) ? AFIELDS : isP(it) ? PFIELDS.filter(([, k]) => k === 'codigo' || k === 'ean' || k === 'precio' || it[k]) : FIELDS;

let canal = store.get('sh-canal', 'tienda') === 'internet' ? 'internet' : 'tienda', f = 'all';
const open = new Set();
const match = it => { if (f === 'lo') return est(it) === 'lo'; if (f === 'no') return est(it) === 'no'; if (f === 'Mini LED') return /Mini LED/.test(it.tec); if (f === 'QLED') return /QLED/.test(it.tec); if (f === 'LED') return it.tec === 'LED'; if (f === 'audio') return isA(it); if (f === 'proy') return isP(it); if (f === 'dev') return (it.dev || 0) > 0; return true; };

function cambioP(it) {
  const x = (C.S.cp || []).find(c => c.product_id === it.id && c.oferta !== 'Hisense'); if (!x || (x.pi == null && x.pi_antes == null)) return '';
  const d = new Date(x.at).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });
  return `<div class="cpx">Cambió el ${d} · antes ${x.pi_antes ? money(x.pi_antes) : '—'}${x.pi == null ? ' · ya no se publica' : ''}</div>`;
}
function precios(it) {
  const link = /^\d{6,9}$/.test(it.codigo || '') ? `<a href="${FAL(it.pid || it.codigo)}" target="_blank" rel="noopener">${it.vend === 'Hisense' ? 'Tienda Hisense ↗' : 'Falabella ↗'}</a>` : '';
  return `<div class="pr">${it.web ? '' : `<span>Tienda <b>${it.precio ? money(it.precio) : '—'}</b></span>`}<span>Internet <b>${it.pi ? money(it.pi) : '—'}</b></span>${it.pc ? `<span class="c">CMR <b>${money(it.pc)}</b></span>` : ''}${link}</div>${cambioP(it)}${it.h && it.h.pid ? `<a class="hof" href="${FAL(it.h.pid)}" target="_blank" rel="noopener">Tienda Hisense: ${it.h.pi ? money(it.h.pi) : '—'}${it.h.pc ? ' · CMR ' + money(it.h.pc) : ''} ↗</a>` : ''}`;
}
function card(it) {
  const e = est(it), b = byId(C.saved, it.id), ch = b && b.stock !== it.stock, dv = it.dev || 0, M = esc(it.modelo);
  const estado = it.web ? '<span class="tag web">Solo internet</span>' : `<span class="tag ${e}">${e === 'ok' ? disp(it) + ' para venta' : ESTX[e]}</span>`;
  return `<div class="card it" data-id="${esc(it.id)}">
   <div class="it-top"><span class="it-m">${M}</span>${estado}</div>
   <div class="cds"><span><i>Corto</i>${esc(it.codigo || '—')}</span>${it.web ? '' : it.ean ? `<span><i>Largo</i>${esc(it.ean)}</span>` : '<button type="button" class="addl" data-a="ficha">Añadir código largo</button>'}</div>
   ${precios(it)}
   <div class="tags"><span class="tag tech ${tc(it.tec)}">${esc(isP(it) ? 'Proyector láser' : it.tec)}</span>${isP(it) ? `<span class="tag">${esc(it.brillo || '')}</span>` : isA(it) ? `<span class="tag">${esc(it.canales || '')}</span>` : `${it.hz ? `<span class="tag">${esc(it.hz)}</span>` : ''}${it.so ? `<span class="tag">${esc(it.so)}</span>` : ''}`}${dv ? `<span class="tag dv">${dv} en devolución</span>` : ''}${ch ? `<span class="tag chg">antes ${b.stock}</span>` : ''}</div>
   <div class="ctl">
    ${it.web ? '' : `<div class="k">Stock total<span class="step"><button data-a="dec" aria-label="Restar una unidad de ${M}">−</button><input type="number" min="0" inputmode="numeric" data-a="stk" value="${it.stock}" aria-label="Stock total de ${M}"><button data-a="inc" aria-label="Sumar una unidad a ${M}">+</button></span></div>
    <div class="k dv">En devolución<span class="step"><button data-a="ddec" aria-label="Restar una unidad en devolución de ${M}">−</button><input type="number" min="0" inputmode="numeric" data-a="dstk" value="${dv}" aria-label="Unidades en devolución de ${M}"><button data-a="dinc" aria-label="Sumar una unidad en devolución a ${M}">+</button></span></div>`}
    <button class="lnk" data-a="ficha" aria-expanded="${open.has(it.id)}">${open.has(it.id) ? 'Ocultar ficha' : 'Ver ficha'}</button>
   </div>
   ${open.has(it.id) ? `<div class="codes"><label>Código corto (internet)<input class="inp" data-cc="c" value="${esc(it.codigo)}" inputmode="numeric"></label>${it.web ? '' : `<label>Código largo (caja)<input class="inp" data-cc="l" value="${esc(it.ean || '')}" inputmode="numeric"></label>`}<button class="btn" data-a="codes">Guardar códigos</button><p class="cerr" role="alert" hidden></p></div>
    ${!it.web && R.ean13Svg(it.ean) ? `<figure class="bc">${R.ean13Svg(it.ean)}<figcaption>Para pistolear: sube el brillo del celular y apunta al código.</figcaption></figure>` : ''}
    <table class="spec"><tbody>${FOf(it).filter(([, k]) => !(it.web && k === 'ean')).map(([l, k]) => `<tr><td>${l}</td><td>${k === 'precio' ? (it.precio ? money(it.precio) : '—') : esc(it[k] || '—')}</td></tr>`).join('')}</tbody></table>` : ''}
  </div>`;
}

function draw() {
  const S = C.S, t = $('q').value.trim().toLowerCase();
  const xs = S.items.filter(it => (canal === 'internet' ? !!it.web : !it.web) && match(it) && (!t || (it.modelo + ' ' + it.codigo + ' ' + (it.ean || '') + ' ' + it.tec).toLowerCase().includes(t)));
  const fa = (S.info || {}).precios_falabella_al, g = groups(xs);
  $('list').innerHTML = (fa ? `<p class="sub" style="margin:0 4px 4px">Precios de Falabella al ${fa.slice(8, 10)}/${fa.slice(5, 7)} ${fa.slice(11, 16)}.</p>` : '') +
    (canal === 'internet' ? '<p class="sub" style="margin:0 4px 4px">Modelos que se venden solo por falabella.com. No tienen stock físico en la tienda.</p>' : '') +
    (g.length ? g.map(x => `<div class="grp"><b>${esc(x.k)}</b><span class="sub">${x.l[0].web ? x.l.length + (x.l.length === 1 ? ' modelo' : ' modelos') : x.l.reduce((s, y) => s + disp(y), 0) + ' para venta'}</span></div>${x.l.map(card).join('')}`).join('') : '<div class="empty">Ningún modelo coincide.</div>');
  const u = S.items.reduce((a, x) => a + disp(x), 0), dv = S.items.reduce((a, x) => a + (x.dev || 0), 0), lo = S.items.filter(x => est(x) === 'lo').length, no = S.items.filter(x => est(x) === 'no').length;
  $('hstats').innerHTML = `<div class="stat"><b>${u}</b><span>para venta</span></div><div class="stat"><b>${dv}</b><span>devolución</span></div><div class="stat w ${lo ? 'al' : ''}"><b>${lo}</b><span>a reponer</span></div><div class="stat w ${no ? 'al' : ''}"><b>${no}</b><span>sin stock</span></div>`;
  const n = C.pending(); $('save').hidden = !n; $('pend').textContent = n === 1 ? '1 cambio' : n + ' cambios';
}

const setStock = (id, v) => { const it = byId(C.S, id); it.stock = Math.max(it.dev || 0, Math.floor(Number(v) || 0)); C.render(); };
const setDev = (id, v) => { const it = byId(C.S, id), n = Math.min(it.stock, Math.max(0, Math.floor(Number(v) || 0))); if (n) it.dev = n; else delete it.dev; C.render(); };
export function mount() {
  $('list').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const card = b.closest('.it'), id = card.dataset.id, it = byId(C.S, id), a = b.dataset.a;
    if (a === 'inc') setStock(id, it.stock + 1); else if (a === 'dec') setStock(id, it.stock - 1);
    else if (a === 'dinc') setDev(id, (it.dev || 0) + 1); else if (a === 'ddec') setDev(id, (it.dev || 0) - 1);
    else if (a === 'ficha') { open.has(id) ? open.delete(id) : open.add(id); C.render(); }
    else if (a === 'codes') {
      const cc = card.querySelector('[data-cc=c]').value.trim(), lEl = card.querySelector('[data-cc=l]'), cl = lEl ? lEl.value.trim() : '', er = card.querySelector('.cerr');
      if (cl && !R.eanNorm(cl)) { er.textContent = 'El código largo debe tener 13 dígitos y un dígito verificador correcto. Revísalo en la caja del televisor.'; er.hidden = false; return; }
      C.commit([{ id: uid(), type: 'product.codes', product_id: id, cod_corto: cc, cod_largo: cl }]);
    }
  });
  $('list').addEventListener('change', e => { const a = e.target.dataset.a; if (!a) return; const id = e.target.closest('.it').dataset.id; if (a === 'stk') setStock(id, e.target.value); else if (a === 'dstk') setDev(id, e.target.value); });
  document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => { f = c.dataset.f; document.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x === c)); C.render(); }));
  document.querySelectorAll('.cnl').forEach(b => { b.setAttribute('aria-pressed', b.dataset.c === canal); b.addEventListener('click', () => { canal = b.dataset.c; store.set('sh-canal', canal); document.querySelectorAll('.cnl').forEach(x => x.setAttribute('aria-pressed', x === b)); C.render(); }); });
  $('q').addEventListener('input', () => C.render());
  $('disc').addEventListener('click', () => C.discard());
  $('go').addEventListener('click', () => { C.commit(null, $('mnote').value.trim()); $('mnote').value = ''; });
  $('csv').addEventListener('click', async () => {
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const rows = [['Modelo', 'Código', 'Código largo', 'Stock total', 'Disponible', 'En devolución', 'Estado', 'Ficha'], ...C.S.items.map(it => [it.modelo, it.codigo, it.ean || '', it.stock, disp(it), it.dev || 0, ESTX[est(it)], FOf(it).slice(1).filter(x => x[1] !== 'nota').map(x => x[0] + ': ' + (x[1] === 'precio' ? (it.precio ? money(it.precio) : '—') : (it[x[1]] || '—'))).join(' | ')])];
    try { await navigator.clipboard.writeText(rows.map(r => r.map(q).join(',')).join('\n')); $('csvmsg').textContent = 'Copiado. Pégalo en Excel o Google Sheets.'; } catch (e) { $('csvmsg').textContent = 'No se pudo copiar en este visor.'; }
  });
  return draw;
}
