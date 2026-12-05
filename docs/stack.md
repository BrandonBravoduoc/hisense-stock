# Stack tecnológico (Fase 2 · versión corta)

Criterios: salir hoy en ≤ 2 h, $0 al mes, reutilizar la interfaz del artefacto, que lo mantenga una persona y que funcione sin internet.

| Capa | Opción A | Opción B | Elegida | Por qué |
|---|---|---|---|---|
| Frontend | **HTML + JS sin framework (el del artefacto) + PWA** | React / Next.js | **A** | Ya está hecho y probado; reescribirlo en React no cabe en 2 h |
| Backend | **Funciones serverless de Vercel (Node.js, carpeta `/api`)** | Netlify Functions / Cloudflare Workers | **Vercel** | Gratis, se despliega junto con la página y tiene integración directa con Neon |
| Base de datos | **Neon PostgreSQL (driver `pg`)** | Supabase / Upstash Redis | **Neon** | Decisión del usuario; SQL real, transacciones y capa gratuita |
| Acceso | **PIN de tienda → token firmado (HMAC) guardado en el celular** | Correo con enlace mágico (Neon Auth / Auth.js) | **PIN** | Se hace en minutos; el correo queda para la siguiente iteración |
| Sin internet | **Service worker (caché de la app) + cola de pendientes en `localStorage`** | Base local completa (IndexedDB + sincronización bidireccional) | **Cola simple** | Cubre "registrar sin señal y enviar después" sin la complejidad de una sincronización completa |
| Hosting | **Vercel Hobby (gratis)** | Netlify / AWS (S3 + Lambda) | **Vercel** | Un solo lugar para página y API, HTTPS automático, despliegue en minutos |

**Costo:** $0 (Vercel Hobby + Neon Free).
**Herramientas:** una cuenta en GitHub (para subir el código), una en Vercel y una en Neon.
