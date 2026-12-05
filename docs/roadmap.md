# Roadmap (Fase 6 · versión corta)

## Sprint 0 — Esta noche (≈ 2 h): MVP en producción

| Bloque | Tiempo | Entregable | Skill |
|---|---|---|---|
| 1. Base de datos | 15 min | `schema.sql`: tablas y catálogo de 25 productos con fichas, códigos y precios | senior-backend |
| 2. API | 35 min | `/api/login`, `/api/state`, `/api/ops` con idempotencia y deltas | senior-backend |
| 3. Interfaz | 40 min | El HTML del artefacto conectado a la API, pantalla de PIN, cola sin internet, manifest y service worker | senior-frontend |
| 4. Repositorio y CI/CD | 15 min | Repositorio en GitHub, `main` protegida, workflows `ci.yml` y `db-migrate.yml`, etiqueta `v0.1.0` | senior-devops |
| 5. Despliegue y prueba | 25 min | Neon + Vercel conectados al repositorio; prueba con 2 celulares, con y sin señal | senior-devops |

**Terminado cuando:**
- Los 4 vendedores entran con el PIN desde su celular.
- Una venta registrada en un celular aparece en otro al recargar.
- Una venta hecha sin señal se envía sola al volver la conexión, sin duplicarse.
- Las reglas de Boleta, cupón, meta semanal y totales por mes dan lo mismo que en el artefacto.

## Sprint 1 — Próxima semana

- Cargar los códigos largos que faltan (desde el 50Q4SV) y los códigos de las barras de sonido.
- Acceso con correo (HU-01 completa).
- Exportar CSV (HU-12) y agregar productos (HU-11).
- Actualización automática cada cierto tiempo para ver ventas de los demás sin recargar.

## Sprint 2 — Después

- Escaneo del código largo con la cámara (HU-14).
- Reporte por vendedor (HU-15).
- Sincronización más completa sin internet, si el uso lo pide.

## Riesgos

| Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|
| No alcanzan las 2 h | Media | Medio | Recortar a lo imprescindible: login, stock, ventas y totales; el resto, mañana |
| Cuentas de Vercel, Neon o GitHub no listas | Media | Alto | Crearlas primero (5 min cada una) mientras se escribe el código |
| Celular sin señal por varias horas | Media | Bajo | Cola persistente; aviso visible de pendientes |
| Neon dormido: la primera carga tarda 1–2 s | Alta | Bajo | La app muestra los datos guardados en el celular mientras carga |
| PIN compartido fuera del equipo | Baja | Medio | Cambiar `APP_PIN` y `TOKEN_SECRET` en Vercel |
| Precios o stock distintos entre celulares sin señal | Media | Bajo | Ajustes por delta; al reconectar se recarga el estado del servidor |
