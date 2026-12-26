// Núcleo compartido por todas las páginas: datos, cola sin conexión, sincronización, ingreso con PIN,
// barra inferior, modo claro/oscuro y utilidades. Cada página exporta mount(), que conecta sus controles y devuelve su función de dibujo.
import * as R from '../rules.js';
export { R };

// ── Utilidades ──
export const $ = id => document.getElementById(id);
export const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = n => '$' + Math.round(Number(n) || 0).toLocaleString('es-CL');
export const pct = (a, b) => (b ? (a / b * 100).toFixed(1).replace('.', ',') + ' %' : '—');
const pad = n => String(n).padStart(2, '0');
export const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
export const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MESC = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const ymLabel = ym => { const [y, m] = ym.split('-'); return MES[+m - 1].replace(/^./, c => c.toUpperCase()) + ' ' + y; };
export const dLabel = f => { const [y, m, d] = f.split('-').map(Number); const w = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][new Date(y, m - 1, d).getDay()]; return w + ' ' + d + ' ' + MESC[m - 1]; };
export const longDate = () => new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase());
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
const clone = o => JSON.parse(JSON.stringify(o));
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
export const store = ls;

// ── Productos ──
export const disp = it => Math.max(0, (it.stock || 0) - (it.dev || 0));
export const est = it => it.web ? 'web' : disp(it) <= 0 ? 'no' : disp(it) <= it.min ? 'lo' : 'ok';
export const ESTX = { no: 'Sin stock', lo: 'Reponer', ok: 'OK', web: 'Solo internet' };
export const isA = it => it && it.cat === 'audio';
export const isP = it => it && it.cat === 'proy';
export const byId = (st, id) => st.items.find(x => x.id === id);
const inch = it => isA(it) ? 9999 : isP(it) ? 9998 : (parseInt(it.modelo, 10) || 999);
/** Agrupa por tamaño (pulgadas), luego proyectores y barras de sonido. */
export function groups(items) {
  const g = [];
  [...items].sort((x, y) => inch(x) - inch(y) || x.modelo.localeCompare(y.modelo)).forEach(it => {
    const k = isA(it) ? 'Barras de sonido' : isP(it) ? 'Proyectores láser' : inch(it) < 999 ? inch(it) + ' pulgadas' : 'Otros';
    let x = g.find(z => z.k === k); if (!x) { x = { k, l: [] }; g.push(x); } x.l.push(it);
  });
  return g;
}

// ── Estado: lo último del servidor + la cola local, y una copia de trabajo (S) para cambios sin guardar ──
const KC = 'sh-cache', KQ = 'sh-queue', KT = 'sh-token';
let server = ls.get(KC, null), queue = ls.get(KQ, []), token = ls.get(KT, '');
let online = navigator.onLine, flushing = false, lastSync = ls.get('sh-last', 0) ? new Date(ls.get('sh-last', 0)) : null;
export let lastErr = '';
export let saved, S;

function fromServer(st) {
  return {
    items: st.products.map(p => { const it = { ...(p.ficha || {}), id: p.id, modelo: p.modelo, codigo: p.cod_corto || '', ean: p.cod_largo || '', precio: p.precio, pi: p.precio_internet || 0, pc: p.precio_cmr || 0, stock: p.stock, min: p.min }; if (p.cat === 'audio' || p.cat === 'proy') it.cat = p.cat; if (p.dev) it.dev = p.dev; return it; }),
    sales: st.sales.map(s => ({ id: s.id, f: s.f, iid: s.product_id, m: s.modelo, q: s.q, p: s.p, sub: s.sub, cup: s.cup, cmr: !!s.cmr, dcmr: s.dcmr || 0, desc: s.descu, tot: s.tot, tipo: s.tipo, vend: s.vend, late: s.late, ded: s.ded, n: s.nota || '', at: s.created_at })),
    metas: { ...st.metas }, info: { ...(st.info || {}) }, cp: st.cambiosPrecio || [], updated: st.serverTime, version: st.version
  };
}
function applyLocal(st, op) {
  const x = op.product_id ? st.items.find(i => i.id === op.product_id) : null;
  switch (op.type) {
    case 'sale.create': { const s = op.sale, it = st.items.find(i => i.id === s.product_id); if (!it || st.sales.some(v => v.id === s.id)) return; const k = R.saleCalc({ ...s, pc: it.pc }), ded = R.dedFor(s.tipo, k.q, it.stock - (it.dev || 0)); it.stock -= ded;
      st.sales.unshift({ id: s.id, f: s.fecha, iid: it.id, m: it.modelo, q: k.q, p: k.p, sub: k.sub, cup: !!s.cup, cmr: k.dcmr > 0, dcmr: k.dcmr, desc: k.descu, tot: k.tot, tipo: s.tipo, vend: s.vend, late: !!s.late, ded, n: s.nota || '', at: new Date().toISOString() }); break; }
    case 'sale.void': { const v = st.sales.find(z => z.id === op.sale_id); if (!v) return; st.sales = st.sales.filter(z => z !== v); const it = st.items.find(i => i.id === v.iid); if (it) it.stock += v.ded || 0; break; }
    case 'stock.adjust': if (x) x.stock = Math.max(x.dev || 0, x.stock + op.delta); break;
    case 'dev.adjust': if (x) { const n = Math.min(x.stock, Math.max(0, (x.dev || 0) + op.delta)); if (n) x.dev = n; else delete x.dev; } break;
    case 'price.set': if (x) { if (op.precio !== undefined) x.precio = op.precio; if (op.precio_internet !== undefined) x.pi = op.precio_internet; if (op.precio_cmr !== undefined) x.pc = op.precio_cmr; } break;
    case 'meta.set': if (op.monto) st.metas[op.mes] = op.monto; else delete st.metas[op.mes]; break;
    case 'product.codes': if (x) { x.codigo = op.cod_corto || ''; x.ean = op.cod_largo || ''; } break;
  }
}
function rebuild() { saved = server ? fromServer(server) : { items: [], sales: [], metas: {}, info: {}, cp: [], updated: '' }; queue.forEach(op => applyLocal(saved, op)); }
rebuild(); S = clone(saved);

/** Cambios sin guardar de la copia de trabajo, convertidos en operaciones (stock, devolución, precios, metas). */
function genOps(note) {
  const ops = [];
  S.items.forEach(it => { const b = byId(saved, it.id); if (!b) return; const d = it.stock - b.stock, dd = (it.dev || 0) - (b.dev || 0), dvo = () => ops.push({ id: uid(), type: 'dev.adjust', product_id: it.id, delta: dd, nota: note || 'Devolución' });
    if (dd < 0) dvo(); if (d) ops.push({ id: uid(), type: 'stock.adjust', product_id: it.id, delta: d, nota: note || 'Ajuste de stock' }); if (dd > 0) dvo();
    if ((it.precio || 0) !== (b.precio || 0) || (it.pi || 0) !== (b.pi || 0) || (it.pc || 0) !== (b.pc || 0)) ops.push({ id: uid(), type: 'price.set', product_id: it.id, precio: it.precio || 0, precio_internet: it.pi || 0, precio_cmr: it.pc || 0 }); });
  new Set([...Object.keys(S.metas), ...Object.keys(saved.metas)]).forEach(k => { if ((S.metas[k] || 0) !== (saved.metas[k] || 0)) ops.push({ id: uid(), type: 'meta.set', mes: k, monto: S.metas[k] || 0 }); });
  return ops;
}
export const pending = () => genOps('').length;
export function discard() { S = clone(saved); render(); }

async function api(path, opt = {}) {
  const r = await fetch(path, { ...opt, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token } });
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error(j.error || 'Error ' + r.status); e.status = r.status; throw e; }
  return j;
}
function setServer(st) { const dr = genOps(''); server = st; ls.set(KC, st); rebuild(); S = clone(saved); dr.forEach(op => applyLocal(S, op)); lastSync = new Date(); ls.set('sh-last', +lastSync); render(); }
/** Vuelve a leer lo guardado en el celular (otra página pudo registrar ventas o cambios mientras esta estaba precargada). */
function reloadLocal() { const dr = genOps(''); server = ls.get(KC, null); queue = ls.get(KQ, []); token = ls.get(KT, ''); const t = ls.get('sh-last', 0); lastSync = t ? new Date(t) : null; rebuild(); S = clone(saved); dr.forEach(op => applyLocal(S, op)); render(); }
/** Sincroniza al abrir solo si hay cambios por enviar o si pasó más de 1 minuto: así cambiar de página no espera al servidor. */
const maybeFlush = () => { if (!token) return; if (queue.length || !lastSync || Date.now() - lastSync > 60000) flush(); };
export async function flush() {
  if (flushing || !token) return; flushing = true; renderSync();
  try {
    let rej = '';
    while (queue.length) {
      const part = queue.slice(0, 200), r = await api('/api/ops', { method: 'POST', body: JSON.stringify({ ops: part }) });
      const done = new Set([...r.applied, ...r.rejected.map(x => x.id)]); queue = queue.filter(o => !done.has(o.id)); ls.set(KQ, queue);
      if (r.rejected.length) rej = 'El servidor rechazó ' + r.rejected.length + ' cambio(s): ' + r.rejected.map(x => x.error).join(', ');
      setServer(r.state);
    }
    if (!queue.length && (!lastSync || Date.now() - lastSync > 1500)) setServer(await api('/api/state'));
    online = true; if (lastErr !== rej) { lastErr = rej; render(); }
  } catch (e) {
    if (e.status === 401) { token = ''; ls.set(KT, ''); showLogin(); }
    else if (e.status) { online = true; lastErr = 'El servidor respondió con un error (' + e.message + '). Lo registrado queda guardado en este celular y se enviará después.'; render(); }
    else online = false;
  } finally { flushing = false; renderSync(); }
}
/** Guarda los cambios de la copia de trabajo y las operaciones extra (ventas, anulaciones, códigos). */
export function commit(extra, note) {
  const ops = [...genOps(note || ''), ...(extra || [])];
  queue.push(...ops); ls.set(KQ, queue); rebuild(); S = clone(saved); render(); flush(); return true;
}
/** Para el stock fresco antes de vender. */
export const freshen = () => { if (!lastSync || Date.now() - lastSync > 10000) flush(); };

// ── Ventas y metas ──
export const salesOf = ym => S.sales.filter(v => v.f.slice(0, 7) === ym);
export const sumT = a => a.reduce((x, v) => x + v.tot, 0);
export const sumQ = a => a.reduce((x, v) => x + v.q, 0);
export const weeksOf = (ym, last) => R.weeksOf(ym, salesOf(ym), S.metas[ym] || 0, today(), last).map(w => ({ ...w, lab: w.a + '–' + w.b + ' ' + MESC[+ym.slice(5) - 1] }));
export function months() { const s = new Set([today().slice(0, 7), ...S.sales.map(v => v.f.slice(0, 7)), ...Object.keys(S.metas)]); return [...s].sort().reverse(); }

// ── Interfaz común: barra inferior, indicador de sincronización, tema, ingreso ──
const IC = {
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  stock: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  vender: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  historial: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  metas: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  flower: '<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5C10 6 10.5 3 12 3s2 3 0 6.5M14.5 12c3.5-2 6.5-1.5 6.5 0s-3 2-6.5 0M12 14.5c2 3.5 1.5 6.5 0 6.5s-2-3 0-6.5M9.5 12C6 14 3 13.5 3 12s3-2 6.5 0"/>'
};
export const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${IC[k]}</svg>`;
const NAV = [['inicio', 'Inicio', '/'], ['stock', 'Stock', '/stock.html'], ['vender', 'Vender', '/vender.html'], ['historial', 'Historial', '/historial.html'], ['metas', 'Metas', '/metas.html']];

// Temas: claro → oscuro → rosado (de prueba) → claro. Sin elección guardada sigue al sistema (claro u oscuro).
const THEMES = { light: { next: 'dark', icon: 'moon', label: 'Cambiar a modo oscuro', color: '#007f7b' }, dark: { next: 'pink', icon: 'flower', label: 'Cambiar a modo rosado', color: '#0a4f4c' }, pink: { next: 'light', icon: 'sun', label: 'Cambiar a modo claro', color: '#c2185b' } };
const curTheme = () => { const t = document.documentElement.dataset.theme; return THEMES[t] ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; };
function toggleTheme() { const t = THEMES[curTheme()].next; document.documentElement.dataset.theme = t; try { localStorage.setItem('sh-theme', t); } catch (e) {} paintTheme(); }
function paintTheme() {
  const b = $('theme'); if (!b) return; const th = THEMES[curTheme()];
  b.innerHTML = icon(th.icon); b.setAttribute('aria-label', th.label); b.title = th.label;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = th.color;
}
function renderSync() {
  const el = $('sync'); if (!el) return; const n = queue.length;
  el.className = 'sync ' + (flushing ? '' : !online ? 'off' : n ? 'pend' : '');
  el.textContent = flushing ? 'Sincronizando…' : !online ? `Sin conexión${n ? ' · ' + n + ' en espera' : ''}` : n ? `${n} por enviar` : lastSync ? 'Al día · ' + lastSync.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false }) : 'Conectando…';
  const v = $('ver'); if (v && server && server.version) v.textContent = `Versión ${server.version.app} · ${server.version.commit}`;
}
function showLogin() { $('login').classList.add('on'); setTimeout(() => $('pin').focus(), 50); }

let pageRender = () => {};
let leaveFns = [];
/** Para limpiar temporizadores o escuchas globales de una página cuando se sale de ella. */
export const onLeave = f => leaveFns.push(f);
export function render() {
  pageRender();
  const n = $('note'); if (n) n.innerHTML = lastErr ? `<p class="msg">${esc(lastErr)}</p>` : '';
  renderSync();
}

// ── Navegación sin recargar: se reemplaza solo #view; la barra inferior y el resto quedan ──
const ROUTES = { '/': '/', '/index.html': '/', '/stock.html': '/stock.html', '/precios.html': '/precios.html', '/vender.html': '/vender.html', '/historial.html': '/historial.html', '/metas.html': '/metas.html' };
const PAGE_OF = { '/': 'inicio', '/stock.html': 'stock', '/precios.html': 'stock', '/vender.html': 'vender', '/historial.html': 'historial', '/metas.html': 'metas' };
const views = new Map();
async function loadView(path) {
  if (views.has(path)) return views.get(path);
  const p = (async () => {
    const r = await fetch(path, { credentials: 'same-origin' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = new DOMParser().parseFromString(await r.text(), 'text/html'), v = d.getElementById('view');
    if (!v) throw new Error('sin vista');
    const o = { html: v.outerHTML, title: d.title, page: v.dataset.page, module: v.dataset.module };
    o.mod = await import(o.module); return o;
  })();
  views.set(path, p); p.catch(() => views.delete(path));
  return p;
}
function setNav(page) { document.querySelectorAll('.nav a').forEach(a => { const on = a.dataset.page === page; if (on) { a.setAttribute('aria-current', 'page'); a.removeAttribute('aria-label'); } else { a.removeAttribute('aria-current'); a.setAttribute('aria-label', a.dataset.label); } }); }
function mountView(mod) {
  leaveFns.forEach(f => { try { f(); } catch (e) {} }); leaveFns = [];
  pageRender = mod.mount() || (() => {});
  const th = $('theme'); if (th) th.addEventListener('click', toggleTheme);
  const sy = $('sync'); if (sy) { sy.addEventListener('click', () => flush()); sy.title = 'Toca para actualizar'; }
  paintTheme(); setNav($('view').dataset.page); render();
}
let navSeq = 0, curHref = location.href;
/** Abre otra sección sin recargar: la vista nueva entra con una transición corta. */
export async function go(href, push = true) {
  const u = new URL(href, location.href), path = ROUTES[u.pathname]; if (!path) { location.href = href; return; }
  if (push && path === ROUTES[location.pathname] && u.hash === location.hash) return;
  if (pending() && !confirm('Tienes cambios sin guardar. ¿Salir sin guardarlos?')) { if (!push) history.pushState({}, '', curHref); return; }
  const seq = ++navSeq; setNav(PAGE_OF[path]);
  let v; try { v = await loadView(path); } catch (e) { location.href = href; return; }
  if (seq !== navSeq) return;
  const swap = () => {
    S = clone(saved);
    const cur = $('view'), tmp = document.createElement('div'); tmp.innerHTML = v.html; cur.replaceWith(tmp.firstElementChild);
    document.title = v.title; if (push) history.pushState({}, '', u.pathname + u.search + u.hash); curHref = location.href;
    window.scrollTo(0, 0); mountView(v.mod);
  };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap); else swap();
}

/** Arranca la app una sola vez: barra inferior, ingreso, tema, sincronización y la vista de la página abierta. */
export async function start() {
  const nav = document.createElement('nav'); nav.className = 'nav'; nav.setAttribute('aria-label', 'Secciones');
  nav.innerHTML = NAV.map(([k, l, h]) => `<a href="${h}" data-page="${k}" data-label="${l}" aria-label="${l}">${icon(k)}<span>${l}</span></a>`).join('');
  document.body.appendChild(nav);
  const lg = document.createElement('div'); lg.className = 'ov'; lg.id = 'login';
  lg.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="lt"><h2 id="lt">Stock y ventas Hisense</h2><p class="sub">Ingresa el PIN de la tienda.</p>
   <form id="lform"><label>PIN<input class="inp" id="pin" type="password" inputmode="numeric" autocomplete="current-password" required></label>
   <button class="btn pri" id="lbtn" type="submit" style="width:100%">Entrar</button><p class="fmsg" id="lmsg" role="status"></p></form></div>`;
  document.body.appendChild(lg);
  const ft = document.createElement('p'); ft.className = 'foot wrap'; ft.innerHTML = '<span id="ver"></span> · <button class="lnk" id="logout" type="button">Cerrar sesión</button>';
  document.body.appendChild(ft);

  $('lform').addEventListener('submit', async e => {
    e.preventDefault(); const m = $('lmsg'), b = $('lbtn'); b.disabled = true; m.textContent = 'Verificando…'; m.className = 'fmsg';
    try {
      const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: $('pin').value }) }); const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'No se pudo entrar'); token = j.token; ls.set(KT, token); $('pin').value = ''; lg.classList.remove('on'); m.textContent = ''; flush();
    } catch (err) { m.textContent = navigator.onLine ? err.message : 'Sin conexión: para entrar la primera vez necesitas internet.'; m.className = 'fmsg e'; }
    b.disabled = false;
  });
  $('logout').addEventListener('click', () => { token = ''; ls.set(KT, ''); showLogin(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintTheme);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || a.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || !ROUTES[u.pathname]) return;
    e.preventDefault(); go(u.href);
  });
  addEventListener('popstate', () => go(location.href, false));

  addEventListener('online', () => { online = true; flush(); });
  addEventListener('offline', () => { online = false; renderSync(); });
  // Sin consultas periódicas: se sincroniza al abrir, al volver a la app (si pasaron 2 min), tras cada cambio y al tocar el indicador.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (!lastSync || Date.now() - lastSync > 120000)) flush(); });
  addEventListener('beforeunload', e => { if (pending()) { e.preventDefault(); e.returnValue = ''; } });
  addEventListener('pageshow', e => { if (e.persisted) { reloadLocal(); if (token) lg.classList.remove('on'); maybeFlush(); } });
  addEventListener('storage', e => { if ([KC, KQ, KT].includes(e.key)) reloadLocal(); });
  if ('serviceWorker' in navigator) { const had = !!navigator.serviceWorker.controller; let rl = false; navigator.serviceWorker.register('/sw.js').then(r => r.update()).catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !rl && !pending()) { rl = true; location.reload(); } }); }

  const first = $('view'), mod = await import(first.dataset.module);
  views.set(ROUTES[location.pathname] || '/', Promise.resolve({ html: first.outerHTML, title: document.title, page: first.dataset.page, module: first.dataset.module, mod }));
  mountView(mod);
  // Deja listas las demás secciones para que abrirlas sea inmediato.
  const warm = () => [...new Set(Object.values(ROUTES))].forEach(p => loadView(p).catch(() => {}));
  ('requestIdleCallback' in window) ? requestIdleCallback(warm, { timeout: 2000 }) : setTimeout(warm, 800);
  const begin = () => { if (!token) showLogin(); else { lg.classList.remove('on'); maybeFlush(); } };
  // Página precargada (Speculation Rules): no consulta nada hasta que el usuario llega a ella, y entonces lee lo último guardado.
  if (document.prerendering) document.addEventListener('prerenderingchange', () => { reloadLocal(); begin(); }, { once: true });
  else begin();
}
