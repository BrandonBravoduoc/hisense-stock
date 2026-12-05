# Nube y despliegue (Fase 5 · versión corta)

```mermaid
flowchart LR
  GH[GitHub: repositorio] -->|push| VC[Vercel Hobby<br/>página + /api]
  VC -->|DATABASE_URL| NE[(Neon Free<br/>PostgreSQL)]
  U[Celulares] -->|HTTPS| VC
```

## Costo

| Ítem | MVP | A 12 meses |
|---|---|---|
| Vercel Hobby | $0 | $0 |
| Neon Free | $0 | $0 |
| Dominio propio | — | Opcional (se usa el `*.vercel.app` gratuito) |

**Supuestos del costo:** 4 usuarios y unas 3.000 ventas al mes (pocos MB al año), muy por debajo de los límites gratuitos de ambos servicios. Revisar los límites vigentes si el uso crece mucho o se suman tiendas.

## Entornos

- **Producción:** rama `main` en Vercel.
- **Pruebas:** Vercel crea una vista previa por cada rama, sin costo. Para el piloto basta con producción.

## Despliegue de esta noche

1. Crear el proyecto en Neon y copiar la cadena de conexión.
2. Pegar `schema.sql` en el editor SQL de Neon y ejecutarlo; carga las tablas y el catálogo.
3. Subir el proyecto a un repositorio de GitHub.
4. En Vercel, importar el repositorio y definir `DATABASE_URL`, `APP_PIN` y `TOKEN_SECRET`.
5. Desplegar, abrir el link en cada celular, entrar con el PIN y agregarla a la pantalla de inicio.

## Respaldos y observabilidad

- **Respaldos:** historial de restauración de Neon (limitado en el plan gratuito) más exportación CSV desde la app, de forma semanal.
- **Logs:** pestaña Logs de Vercel para errores de la API.
- **Alerta mínima:** la app avisa en pantalla si hay operaciones pendientes por enviar.

## Control de versiones y CI/CD

### Ramas (flujo simple tipo GitHub Flow)

```mermaid
flowchart LR
  F[rama cambio/nombre] -->|Pull request| PR{Revisión + checks}
  PR -->|aprobado| M[main]
  M -->|automático| P[Producción en Vercel]
  F -->|automático| PV[Vista previa en Vercel<br/>link propio para probar]
```

- **`main`** = lo que está en producción. No se edita directo: todo cambio entra por pull request.
- **`cambio/<descripcion>`** = una rama por ajuste, por ejemplo `cambio/codigos-largos`. Cada push genera una **vista previa** con su propio link para probar en el celular antes de publicar.
- **Commits** con prefijo: `feat:` (función nueva), `fix:` (corrección), `chore:` (mantenimiento), `docs:`.
- **Versiones** con etiqueta semántica: `v0.1.0` = MVP de esta noche; `v0.2.0` = Sprint 1. La app muestra en el pie la versión y el commit publicado.

### Workflows de GitHub Actions

| Archivo | Cuándo corre | Qué hace |
|---|---|---|
| `.github/workflows/ci.yml` | En cada pull request y push | Instala dependencias, revisa la sintaxis de la API y de la interfaz y corre las pruebas de reglas de negocio (cupón, Boleta, meta semanal, totales por mes). Si falla, el PR no se puede unir |
| `.github/workflows/db-migrate.yml` | Al unir a `main`, si cambió `db/migrations/` | Aplica en Neon las migraciones SQL pendientes, en orden y una sola vez cada una (tabla `schema_migrations`) |

**Despliegue:** lo hace la integración Git de Vercel. Push a `main` publica en producción y push a otra rama crea una vista previa, sin pasos manuales.

**Protección de `main`** (Settings → Branches en GitHub): exigir pull request y que el check `ci` pase antes de unir.

**Secretos:** `DATABASE_URL` en GitHub Actions (para migraciones) y en Vercel (para la API); `APP_PIN` y `TOKEN_SECRET` solo en Vercel.

### Volver atrás

Si una versión sale mal, en Vercel → Deployments → la versión anterior → **Promote to Production**. Toma segundos. Los datos no se tocan.

### Más adelante (opcional)

La integración Neon–Vercel puede crear una copia de la base de datos por cada vista previa, para probar sin tocar los datos reales.
