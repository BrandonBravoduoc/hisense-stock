# Requisitos — App de stock y ventas Hisense (piloto)

Fase 1 · Descubrimiento · 5 de diciembre de 2026

## Resumen del producto

Aplicación web sencilla, usable desde el celular, para que los 4 vendedores de la tienda lleven el **stock** de televisores y barras de sonido Hisense, registren las **ventas** y sigan la **meta mensual**, sin depender de Claude. Toma como base la interfaz que ya funciona en el artefacto "Stock y ventas Hisense" y le suma lo que el artefacto no puede dar: un link propio, datos compartidos entre los 4 celulares y funcionamiento sin internet.

**Propuesta de valor:** en segundos se sabe qué hay disponible para vender, cuánto se lleva vendido hoy, esta semana y este mes, y cuánto falta para la meta, sin planillas ni cálculos a mano.

## Usuarios

| Usuario | Quiénes | Objetivo |
|---|---|---|
| Vendedor | Brandon, Barbara, Nicolas y Nicole (4 personas, mismos permisos; Nicole entró el 12 dic 2026; Vania se retiró el 6 dic 2026) | Registrar ventas rápido, saber qué hay disponible y ver el avance de la meta |

No hay administrador ni otros roles en el piloto: los 4 pueden hacer todo.

## Historias de usuario del MVP (MoSCoW)

### Must (imprescindible)

**HU-01 · Acceso**
Como vendedor quiero entrar con un PIN de la tienda o con mi correo para que solo el equipo use la app.
- Sin PIN o sesión válida no se ve ni se modifica nada.
- La sesión se mantiene en el celular; no hay que entrar en cada uso.
- Si entra con correo, la app sugiere su nombre como vendedor en las ventas.

**HU-02 · Ver stock**
Como vendedor quiero ver el stock separado por pulgadas (y las barras de sonido al final) para saber qué puedo vender.
- Cada producto muestra unidades **disponibles** y **en devolución** por separado.
- Estado por producto: OK, Reponer (2 o menos disponibles) o Sin stock.
- Filtros: A reponer, Sin stock, En devolución, por tecnología y Barras de sonido; buscador.

**HU-03 · Ajustar stock**
Como vendedor quiero sumar o restar unidades disponibles y en devolución para reflejar llegadas, devoluciones y conteos.
- Botones − / + y escritura directa; nunca bajan de 0.
- Cada ajuste queda registrado internamente con fecha, hora y vendedor.

**HU-04 · Registrar venta**
Como vendedor quiero registrar una venta en pocos toques para que se sume a los totales.
- Campos: modelo (lista ordenada por pulgada), cantidad, precio unitario, tipo (Kiosco, Boleta o F12), vendedor, cupón y descripción opcional.
- Fecha automática de hoy; opción "Venta de un día anterior" limitada a días pasados del mes en curso.
- El precio se completa solo si el modelo tiene precio cargado; se puede cambiar solo para esa venta.
- Cupón: 10 % por unidad con tope de $50.000 por unidad; subtotal, descuento y total visibles antes de registrar.
- No se bloquean productos sin stock (se vende por internet).
- **Solo las ventas por Boleta descuentan stock disponible de tienda**, hasta 0.
- Botón Limpiar para vaciar el formulario.

**HU-05 · Anular venta**
Como vendedor quiero anular una venta mal ingresada para corregirla.
- Pide confirmación.
- Devuelve al stock solo las unidades que esa venta había descontado.

**HU-06 · Resúmenes**
Como vendedor quiero ver lo vendido hoy, esta semana y este mes para saber cómo vamos.
- Montos completos, sin redondear.
- Separado por tipo de venta y por vendedor.
- Totales por mes **separados**: nunca se suman meses distintos.
- Ventas por semana, agrupadas por día, con la fecha de cada venta.

**HU-07 · Meta mensual**
Como vendedor quiero cargar la meta del mes y ver cuánto toca vender cada semana.
- Una meta por mes, editable, con botón propio de guardar.
- Reparto en partes iguales por semana (lunes a domingo, recortadas al mes); al cerrar una semana, lo que sobró o faltó se reparte entre las que quedan.

**HU-08 · Precios**
Como vendedor quiero editar el precio de cada producto para que se cargue solo al vender.
- Lista desplegable con todos los productos; los sin precio se marcan.

**HU-09 · Códigos corto y largo**
Como vendedor quiero guardar el **código corto** (ventas por internet) y el **código largo** (el que se usa en caja) de cada producto, y buscar por cualquiera de los dos.
- Ambos visibles en la ficha del producto y editables.
- El buscador de stock y el selector de venta encuentran el producto por modelo, código corto o código largo.

**HU-10 · Sin internet**
Como vendedor quiero seguir registrando ventas y ajustando stock cuando no hay señal en la tienda.
- La app abre y funciona sin conexión si ya se usó antes en ese celular.
- Lo hecho sin conexión queda pendiente y se sincroniza solo al volver la señal, con un aviso visible de "pendiente de sincronizar".
- Ninguna venta se pierde aunque dos celulares registren ventas sin conexión al mismo tiempo.

### Should (importante, no bloquea el lanzamiento)

- **HU-11** Agregar productos nuevos (televisor o barra de sonido) con su ficha técnica.
- **HU-12** Exportar stock y ventas a CSV para abrir en Excel.
- **HU-13** Ver en cada venta quién la registró y desde qué celular (auditoría simple).

### Could (deseable)

- **HU-14** Escanear el código largo con la cámara del celular para elegir el producto al vender.
- **HU-15** Reporte de ventas por vendedor en el mes.

### Won't (fuera del MVP)

Ver sección "Fuera de alcance".

## Requisitos no funcionales

| Atributo | Objetivo |
|---|---|
| Usuarios concurrentes | 4 (hasta 10 con margen) |
| Volumen | ~30 productos; hasta ~100 ventas al día; ~3.000 ventas al mes |
| Tiempo de respuesta | Pantallas y registro de venta en menos de 1 s en el celular (la interfaz responde al instante; la sincronización va por detrás) |
| Sin conexión | Registro de ventas y ajustes de stock 100 % disponibles sin internet; sincronización en menos de 1 min tras recuperar señal |
| Disponibilidad | La que den las capas gratuitas (objetivo ≥ 99 %); sin internet la app sigue operando localmente |
| Dispositivos | Celulares Android e iPhone con navegador actual; también computador |
| Presupuesto | **$0 al mes**: solo capas gratuitas |
| Datos | Solo datos de negocio: productos, stock, ventas, metas y precios. **Sin datos personales de clientes** |
| Respaldo | Exportación CSV manual y respaldo del proveedor de base de datos |
| País | Chile; montos en pesos chilenos sin decimales; hora de America/Santiago |

## Fuera de alcance (MVP)

- Pagos o transacciones en línea, boletas o integración con el sistema de caja.
- Datos de clientes (nombre, RUT, teléfono, correo).
- Roles distintos (administrador, supervisor) o permisos por vendedor.
- Varias tiendas.
- Migración de datos desde el artefacto de Claude: la app parte vacía y solo almacena desde su puesta en marcha.
- App nativa en tiendas (App Store / Google Play): será una web instalable en el celular.

## Decisiones confirmadas

- **Plazo:** el MVP se despliega **esta noche, en un máximo de 2 horas** (5 de diciembre de 2026).
- **Base de datos:** **Neon** (PostgreSQL administrado, capa gratuita).

## Impacto del plazo de 2 horas en el alcance

Con 2 horas, el MVP de esta noche prioriza lo que ya está probado en el artefacto. Las historias se reparten así:

| Esta noche (MVP) | Siguiente iteración |
|---|---|
| HU-01 Acceso con PIN de tienda | Acceso con correo |
| HU-02 a HU-08 (stock, ventas, anular, resúmenes, meta, precios) | HU-11 a HU-15 |
| HU-09 Códigos corto y largo, con búsqueda | Escaneo con cámara (HU-14) |
| HU-10 Sin internet, versión básica: la app abre sin señal y guarda pendientes en el celular hasta poder enviarlos | Sincronización avanzada y resolución de conflictos |

## Para la siguiente fase (Fase 2 · Stack)

- Dónde se aloja la interfaz y la API: Neon guarda los datos, pero no sirve páginas web. Hace falta un hosting gratuito para la página y el backend (por ejemplo Vercel); se define en la Fase 2.
- Quién mantiene la app y con qué tecnologías.
- PIN y/o correo: mecanismo concreto de acceso.
- Escaneo de códigos con cámara.
