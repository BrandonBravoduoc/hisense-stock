# App de stock y ventas Hisense (piloto)

Web app sencilla (PWA) para que 4 vendedores (Brandon, Barbara, Nicolas, Nicole; Nicole entró el 12 dic 2026; Vania se retiró el 6 dic 2026, sus ventas pasadas se mantienen) lleven stock, ventas y meta mensual de televisores y barras de sonido Hisense, sin depender de Claude. Base visual y funcional: el artefacto "Stock y ventas Hisense".

## Estado

- Fases 1 a 6 de diseño: listas (versión corta por plazo).
- Sprint 0 (MVP): desplegado en https://hisense-stock.vercel.app (Neon + Vercel + GitHub Actions).
- Códigos largos (EAN-13 694…) cargados para los 21 TV (50Q6QV con el código interno 208… de la tienda); la ficha muestra el código de barras para pistolear.
- Precios de falabella.com automáticos (`.github/workflows/precios-falabella.yml` + `scripts/falabella-precios.mjs`): 2 veces al día (07:17 y 13:17) actualiza precio internet/CMR en la base sin aprobación; registra cada cambio en `precios_log` y la tarjeta muestra "Cambió el … · antes $…" por 36 h. Cambios >50 % no se aplican (posible error de lectura). Modelos nuevos solo se informan en el resumen de la ejecución. El precio tienda no se toca.
- Pendiente Sprint 1: códigos corto y largo de las barras de sonido; acceso con correo; CSV; agregar productos; evaluar ORM (Drizzle).

## Stack

- Frontend: HTML + JS del artefacto, como PWA (manifest + service worker).
- Backend: funciones serverless de Vercel (`/api/login`, `/api/state`, `/api/ops`), driver `pg`.
- Base de datos: Neon PostgreSQL (driver `pg` por TCP con la connection string pooled; permite probar con PostgreSQL local y en CI).
- Acceso: PIN de tienda → token HMAC de 30 días.
- Hosting: Vercel Hobby + Neon Free = $0.

## Decisiones tomadas

- 4 usuarios con los mismos permisos; sin administrador en el piloto.
- Acceso por PIN de tienda ahora; correo en el Sprint 1.
- Cada producto guarda código corto (internet) y código largo (caja); se busca por ambos.
- Interfaz (26 dic 2026): una página por función con barra inferior (Inicio, Stock, Vender, Historial, Metas); Stock tiene Inventario y Precios; Stock y Vender separan los modelos de tienda de los solo internet (`ficha.web`), cada modelo una sola vez; tema claro → oscuro → rosado (de prueba) con el botón del encabezado, guardado en `sh-theme`; aviso al salir con cambios sin guardar. Cambio de página fluido: cada HTML sigue funcionando solo, pero al tocar un enlace interno `core.go()` trae el `#view` de la otra página y lo reemplaza sin recargar (barra inferior fija, transición `startViewTransition`, historial del navegador con pushState, aviso si hay cambios sin guardar); las demás vistas y sus módulos se precargan al abrir. Cada `js/<página>.js` exporta `mount()` (conecta controles, devuelve `draw`; limpiar con `onLeave`). Service worker que responde desde caché y actualiza en segundo plano (subir `CACHE` en `sw.js` en cada versión), fuente Inter local (`public/fonts`) y sincronización al abrir solo si hay cambios por enviar o pasó más de 1 minuto.
- Sincronización sin consultas periódicas: al abrir la app, al volver a ella (si pasaron 2 min), al empezar una venta, tras cada cambio y al tocar el indicador.
- Sin internet: cola de operaciones idempotentes (UUID) en el celular; stock por deltas.
- Presupuesto $0; sin datos personales; sin pagos; sin migrar ventas del artefacto. Se precarga el catálogo (39 productos; 75U7ESG y 85U7ESG con oferta principal de Falabella 80913963/80913964 y la de la tienda Hisense en `ficha.h`, migración 013, sin duplicar modelos con los 3 proyectores láser de la migración 010, categoría `proy`; antes 36 desde la migración 007: modelos vendidos por Falabella o por la tienda oficial Hisense en falabella.com) con fichas, códigos y precios. Precios internet/CMR de falabella.com: oferta principal en `precio_internet`/`precio_cmr`, oferta de la tienda Hisense en `ficha.h` (sku, pid, pi, pc); los enlaces usan el product id (`pid`), que en vendedores externos es distinto del SKU.
- Plazo: MVP desplegado el 5 dic 2026 en ≈ 2 h.
- Reglas de negocio: solo Boleta descuenta stock (hasta 0); cupón 10 % por unidad con tope $50.000; meta mensual en semanas iguales con arrastre; cumplimiento del mes en Inicio como una sola tarjeta desplegable: cerrada muestra el avance a la meta y, cumplida, solo el objetivo en curso (120 % → 130 % → 150 % a medida que se logra, con monto, avance, lo que falta y por día); abierto, la escala completa 100/120/130/150 % en 4 tramos iguales; recuerda si quedó abierto (`sh-sc-open`); meta con fecha de corte aparte (`CORTES` en `public/rules.js`; dic 2026 = día 23): misma meta del mes, semanas del 1 al corte con el mismo arrastre, sin cambiar la meta mensual; meses nunca se suman; el stock es el total de la tienda e incluye las unidades en devolución (para venta = stock − devolución; devolución ≤ stock); Boleta solo descuenta unidades para venta; código largo = EAN-13 válido (se rechaza si el dígito verificador no cuadra); productos sin stock se pueden vender.
- Control de versiones: GitHub Flow (`main` protegida, ramas `cambio/*` con pull request); commits `feat:`/`fix:`/`chore:`; versiones semánticas (`v0.1.0` = MVP).
- CI/CD: GitHub Actions (`ci.yml` checks y pruebas; `db-migrate.yml` migraciones Neon) + integración Git de Vercel (vista previa por rama, producción al unir a `main`).
- ADR-001 Neon + Vercel · ADR-002 cola idempotente offline · ADR-003 PIN con token firmado · ADR-004 GitHub Flow + Actions + Vercel Git.

## Documentos

- `docs/requisitos.md` — Fase 1
- `docs/stack.md` — Fase 2
- `docs/arquitectura.md` — Fase 3 (C4, modelo de datos, API, ADR)
- `docs/seguridad.md` — Fase 4
- `docs/infra.md` — Fase 5
- `docs/roadmap.md` — Fase 6

## Estructura

- Páginas separadas por función (estilo B: encabezado turquesa, barra inferior oscura flotante, modo claro/oscuro con botón): `public/index.html` Inicio · `stock.html` Inventario · `precios.html` lista de precios tienda (internet/CMR solo lectura, vienen de Falabella) · `vender.html` registrar venta · `historial.html` Hoy/Semanas/Meses con anular · `metas.html` meta mensual, semanal y con fecha de corte
- `public/js/app.js` entrada de todas las páginas · `public/js/core.js` estado, navegación sin recarga, cola sin conexión, sincronización, ingreso con PIN, barra inferior y tema (lo usan todas las páginas) · `public/js/<página>.js` · `public/css/app.css` · `public/rules.js` reglas compartidas · `public/sw.js` offline (precachea todas las páginas)
- `api/_lib.js` conexión, token y estado · `api/ops.js` operaciones idempotentes
- `db/migrations/*.sql` + `db/migrate.mjs`
- `tests/rules.test.mjs`, `tests/api.test.mjs` (requiere `TEST_DATABASE_URL`)
- `.github/workflows/ci.yml`, `.github/workflows/db-migrate.yml`
