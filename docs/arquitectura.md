# Arquitectura (Fase 3 · versión corta)

**Estilo:** monolito sencillo. Una página web (PWA) y una API pequeña en el mismo proyecto de Vercel, más una base de datos Neon. No hace falta nada más para 4 usuarios.

## Contexto (C4 nivel 1)

```mermaid
flowchart LR
  V[Vendedores x4<br/>celular o PC] -->|HTTPS| App[App Stock y ventas Hisense]
  App --> DB[(Neon PostgreSQL)]
```

## Contenedores (C4 nivel 2)

```mermaid
flowchart LR
  subgraph Celular
    UI[PWA: index.html + JS] --- Q[(Cola de pendientes<br/>localStorage)]
    SW[Service worker<br/>caché offline] --- UI
  end
  subgraph Vercel
    API[/api: login, state, ops/]
  end
  UI -->|fetch + token| API
  API -->|SQL por HTTP| N[(Neon PostgreSQL)]
```

## Modelo de dominio y reglas clave

- **Producto:** televisor o barra de sonido, con código corto (internet), código largo (caja), ficha técnica, precio, unidades **disponibles** y **en devolución**.
- **Venta:** producto, cantidad, precio unitario, cupón, total, tipo (Kiosco, Boleta, F12), vendedor, fecha y si se registró atrasada.
  - Cupón = 10 % por unidad con tope $50.000 por unidad.
  - Solo **Boleta** descuenta stock disponible, hasta 0 (`ded` guarda cuánto se descontó).
  - Anular devuelve `ded` unidades y marca la venta como anulada (no se borra).
- **Meta:** una por mes (`YYYY-MM`). La meta semanal se calcula en la interfaz: semanas lunes–domingo recortadas al mes, partes iguales, con arrastre al cerrar cada semana.
- **Movimiento:** registro de cada cambio de stock (ventas, anulaciones, ajustes y devoluciones).

## Modelo de datos

```mermaid
erDiagram
  PRODUCTS ||--o{ SALES : "se vende en"
  PRODUCTS ||--o{ MOVEMENTS : "cambia por"
  PRODUCTS { text id PK; text modelo; text cat; text cod_corto; text cod_largo; jsonb ficha; int precio; int stock; int dev; int min }
  SALES { uuid id PK; date fecha; text product_id FK; int q; int p; int sub; int descu; int tot; text tipo; text vend; bool late; int ded; text nota; timestamptz created_at; timestamptz voided_at }
  METAS { text mes PK; int monto }
  MOVEMENTS { bigserial id PK; timestamptz at; text product_id FK; int d_stock; int d_dev; text nota }
  OPS { uuid id PK; timestamptz applied_at }
```

## API

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/api/login` | Recibe el PIN y devuelve un token firmado (30 días) |
| GET | `/api/state` | Productos, metas y ventas (no anuladas) para pintar la app |
| POST | `/api/ops` | Recibe una lista de operaciones y las aplica en una transacción |

Operaciones de `/api/ops`: `sale.create`, `sale.void`, `stock.adjust` (con **deltas**, no valores absolutos), `dev.adjust`, `price.set`, `meta.set`, `product.codes`.

## Patrones

- **Idempotencia:** cada operación lleva un UUID generado en el celular. La tabla `OPS` registra las ya aplicadas, así que reenviar después de un corte no duplica ventas.
- **Deltas en el stock:** dos celulares sin señal que ajustan el mismo producto suman sus cambios en vez de pisarse.
- **Cola de pendientes:** sin señal, la interfaz aplica la operación localmente (optimista), la guarda en la cola y la envía al volver la conexión.

## ADR

### ADR-001: Neon + funciones de Vercel en vez de un backend propio
- **Estado:** Aceptado
- **Contexto:** plazo de 2 h, $0 y una sola persona para mantenerlo.
- **Decisión:** API serverless en Vercel y PostgreSQL en Neon.
- **Alternativas:** servidor Node propio (requiere hosting siempre encendido, sin capa gratuita estable); Supabase (válido, pero el usuario eligió Neon).
- **Consecuencias:** cero servidores que administrar. Neon "se duerme" sin uso y la primera consulta puede tardar 1–2 s.

### ADR-002: Cola de operaciones idempotentes para funcionar sin internet
- **Estado:** Aceptado
- **Contexto:** en la tienda a veces no hay señal y no se puede perder ninguna venta.
- **Decisión:** operaciones con UUID, encoladas en el celular y aplicadas en el servidor con `ON CONFLICT DO NOTHING`.
- **Alternativas:** sincronización completa con IndexedDB y CRDT (demasiado para 2 h); exigir conexión (no cumple HU-10).
- **Consecuencias:** simple y segura contra duplicados. Mientras un celular está sin señal, no ve lo que registraron los demás.

### ADR-004: GitHub Flow + GitHub Actions para CI y migraciones; despliegue con la integración Git de Vercel
- **Estado:** Aceptado
- **Contexto:** los cambios deben llegar solos a la web, sin romper producción ni duplicar trabajo.
- **Decisión:** `main` protegida, ramas por cambio con pull request; Actions corre los checks y las migraciones de Neon; Vercel despliega cada push (vista previa) y cada unión a `main` (producción).
- **Alternativas:** desplegar desde Actions con la CLI de Vercel (más configuración y token extra, mismo resultado); Git Flow con rama `develop` (demasiado para 1 persona).
- **Consecuencias:** cada cambio queda versionado, probado y con link de vista previa; volver atrás es un clic. Exige trabajar con ramas y pull requests en vez de editar `main`.

### ADR-003: PIN de tienda con token firmado
- **Estado:** Aceptado
- **Contexto:** 4 usuarios con los mismos permisos y sin presupuesto.
- **Decisión:** PIN en una variable de entorno; la API devuelve un token HMAC con vencimiento.
- **Alternativas:** usuarios con correo y contraseña (más tiempo y más datos personales).
- **Consecuencias:** rápido de implementar. Las ventas no quedan firmadas por la cuenta: el vendedor se elige en cada venta.
