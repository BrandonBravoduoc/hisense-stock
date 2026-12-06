// Lectura de precios de falabella.com y comparación con la base. Sin dependencias: se prueba con node --test.
export const BUSQUEDAS = ['smart tv hisense', 'televisor hisense', 'tv hisense', 'hisense qled', 'hisense mini led',
  'barra de sonido hisense', 'soundbar hisense', 'proyector hisense', 'hisense'];
export const VENDEDORES = /^(Falabella|Hisense)$/i;

const num = v => Number(String(v ?? '').replace(/\D/g, '')) || 0;

/** Extrae los productos Hisense de una página de búsqueda (HTML con __NEXT_DATA__). */
export function parseBusqueda(html) {
  const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) return { productos: [], porPagina: 0 };
  const pp = JSON.parse(m[1])?.props?.pageProps || {};
  const productos = [];
  for (const r of pp.results || []) {
    if (!/hisense/i.test(r.brand || '') || !VENDEDORES.test(r.sellerName || '')) continue;
    if (!/tv|televisor|soundbar|barra|sonido|proyector/i.test(r.displayName || '')) continue;
    const pr = {};
    for (const p of r.prices || []) pr[p.type] = num(p.price?.[0]);
    productos.push({
      sku: String(r.skuId), pid: String(r.productId), vendedor: /hisense/i.test(r.sellerName) ? 'Hisense' : 'Falabella',
      nombre: r.displayName, cmr: pr.cmrPrice || 0, internet: pr.eventPrice || pr.internetPrice || 0, normal: pr.normalPrice || 0
    });
  }
  return { productos, porPagina: (pp.results || []).length, perPage: pp.pagination?.perPage || 48 };
}

/** Modelo a partir del nombre ("Smart TV 50" Hi QLED 4K UHD 50Q6QV" → 50Q6QV). */
export const modeloDe = n => (String(n).toUpperCase().match(/\b(\d{2,3}[A-Z0-9]{3,8}|HS\d{3,4})\b/g) || []).pop() || '';

/**
 * Compara lo publicado con la base. products = filas de la tabla products.
 * Devuelve cambios de precio (oferta principal y oferta Hisense), modelos nuevos y modelos que ya no aparecen.
 */
export function comparar(products, publicados) {
  const porSku = new Map(publicados.map(p => [p.sku, p]));
  const cambios = [], vistos = new Set();
  const v = x => x || null;
  for (const p of products) {
    const f = p.ficha || {};
    const main = porSku.get(String(p.cod_corto || '')) || porSku.get(String(p.id));
    if (main) {
      vistos.add(main.sku);
      if ((p.precio_internet || null) !== v(main.internet) || (p.precio_cmr || null) !== v(main.cmr))
        cambios.push({ id: p.id, modelo: p.modelo, oferta: main.vendedor, antes: [p.precio_internet, p.precio_cmr], ahora: [v(main.internet), v(main.cmr)] });
    }
    if (f.h?.sku) {
      const h = porSku.get(String(f.h.sku));
      if (h) {
        vistos.add(h.sku);
        if (v(f.h.pi) !== v(h.internet) || v(f.h.pc) !== v(h.cmr))
          cambios.push({ id: p.id, modelo: p.modelo, oferta: 'Hisense', h: true, pid: h.pid, sku: h.sku, antes: [f.h.pi, f.h.pc], ahora: [v(h.internet), v(h.cmr)] });
      }
    }
  }
  const nuevos = publicados.filter(p => !vistos.has(p.sku)).map(p => ({ ...p, modelo: modeloDe(p.nombre) }));
  const conCodigo = products.filter(p => /^\d{6,10}$/.test(String(p.cod_corto || '')));
  const ausentes = conCodigo.filter(p => !porSku.has(String(p.cod_corto)) && (p.precio_internet || p.precio_cmr))
    .map(p => ({ id: p.id, modelo: p.modelo }));
  return { cambios, nuevos, ausentes };
}

/**
 * Separa los cambios dudosos (el precio internet sube o baja más de un 50 %): suelen ser errores de lectura.
 * Esos no se aplican solos; quedan en el resumen para revisarlos.
 */
export function separarDudosos(cambios, umbral = 0.5) {
  const ok = [], dudosos = [];
  for (const c of cambios) {
    const [a, b] = [c.antes[0], c.ahora[0]];
    (a && b && Math.abs(b - a) / a > umbral ? dudosos : ok).push(c);
  }
  return { ok, dudosos };
}

const lit = x => (x == null ? 'NULL' : String(Math.round(x)));
const q = s => `'${String(s).replace(/'/g, "''")}'`;

/** SQL de la migración que aplica los cambios (solo precios; los modelos nuevos se agregan a mano). */
export function sqlCambios({ cambios, ausentes }, cuando) {
  const L = [`-- Revisión automática de precios en falabella.com (${cuando}). Generado por scripts/falabella-precios.mjs.`];
  for (const c of cambios) {
    if (c.h) L.push(`UPDATE products SET ficha = jsonb_set(jsonb_set(ficha, '{h,pi}', ${c.ahora[0] == null ? "'null'" : `'${c.ahora[0]}'`}::jsonb), '{h,pc}', ${c.ahora[1] == null ? "'null'" : `'${c.ahora[1]}'`}::jsonb), updated_at = now() WHERE id = ${q(c.id)};  -- ${c.modelo} (tienda Hisense)`);
    else L.push(`UPDATE products SET precio_internet = ${lit(c.ahora[0])}, precio_cmr = ${lit(c.ahora[1])}, updated_at = now() WHERE id = ${q(c.id)};  -- ${c.modelo}`);
  }
  for (const a of ausentes) L.push(`UPDATE products SET precio_internet = NULL, precio_cmr = NULL, updated_at = now() WHERE id = ${q(a.id)};  -- ${a.modelo}: ya no aparece a la venta`);
  L.push(`INSERT INTO info (k, v, updated_at) VALUES ('precios_falabella_al', ${q(cuando)}, now()) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v, updated_at = now();`);
  return L.join('\n') + '\n';
}

const $ = n => (n == null || n === 0 ? '—' : '$' + Number(n).toLocaleString('es-CL'));
/** Resumen en Markdown para el pull request. */
export function resumen(r, cuando) {
  const { cambios, nuevos, ausentes } = r;
  const L = [`## Revisión de precios en falabella.com (${cuando})`, ''];
  if (cambios.length) {
    L.push('### Cambios de precio', '', '| Modelo | Oferta | Internet antes → ahora | CMR antes → ahora |', '|---|---|---|---|');
    for (const c of cambios) L.push(`| ${c.modelo} | ${c.oferta} | ${$(c.antes[0])} → **${$(c.ahora[0])}** | ${$(c.antes[1])} → **${$(c.ahora[1])}** |`);
    L.push('');
  }
  if (ausentes.length) L.push('### Ya no aparecen a la venta (quedan sin precio internet/CMR)', '', ...ausentes.map(a => `- ${a.modelo}`), '');
  if (nuevos.length) {
    L.push('### Modelos Hisense publicados que no están en la app (no se agregan solos)', '', '| SKU | Vendedor | Producto | Internet | CMR |', '|---|---|---|---|---|');
    for (const n of nuevos) L.push(`| ${n.sku} | ${n.vendedor} | ${n.nombre} | ${$(n.internet)} | ${$(n.cmr)} |`);
    L.push('');
  }
  if (r.dudosos?.length) {
    L.push('### No aplicados: cambio mayor al 50 % (revisar a mano)', '', ...r.dudosos.map(c => `- ${c.modelo} (${c.oferta}): ${$(c.antes[0])} → ${$(c.ahora[0])}`), '');
  }
  if (!cambios.length && !ausentes.length && !nuevos.length && !r.dudosos?.length) L.push('Sin cambios.');
  return L.join('\n');
}
