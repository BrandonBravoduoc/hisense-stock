# Stock y ventas Hisense

App web (PWA) para llevar el stock, las ventas y la meta mensual de la tienda. Funciona en el celular, se puede instalar en la pantalla de inicio y sigue registrando ventas sin internet.

- **Interfaz:** `public/` (HTML + JS, sin framework). Reglas de negocio compartidas en `public/rules.js`.
- **API:** `api/` (funciones serverless de Vercel): `login`, `state`, `ops`.
- **Base de datos:** Neon PostgreSQL. Migraciones en `db/migrations/`.
- **Documentación de diseño:** `docs/` y `CLAUDE.md`.

## Puesta en marcha (una sola vez)

1. **Neon:** crea el proyecto y copia la *connection string*. En **SQL Editor**, pega y ejecuta en orden `db/migrations/001_esquema.sql` y `db/migrations/002_catalogo.sql`. Luego ejecuta también:
   ```sql
   CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
   INSERT INTO schema_migrations (name) VALUES ('001_esquema.sql'), ('002_catalogo.sql') ON CONFLICT DO NOTHING;
   ```
   Así el workflow no las vuelve a aplicar.
2. **GitHub:** sube este proyecto a la rama `main` del repositorio. En **Settings → Secrets and variables → Actions**, crea el secreto `DATABASE_URL` con la connection string de Neon.
3. **Vercel:** **Add New → Project**, importa el repositorio y deja el *Framework Preset* en **Other**. En **Environment Variables** agrega:
   - `DATABASE_URL`: la connection string de Neon
   - `APP_PIN`: el PIN de la tienda (6 dígitos)
   - `TOKEN_SECRET`: una cadena larga al azar (por ejemplo, 40 letras y números)
   - `APP_VERSION`: `0.1.0`

   Presiona **Deploy**.
4. Abre el link `*.vercel.app` en cada celular, entra con el PIN y usa **Agregar a pantalla de inicio**.
5. **Proteger `main`** (opcional, recomendado): en GitHub, **Settings → Branches → Add rule** para `main`, con *Require a pull request* y *Require status checks: ci*.

## Cómo publicar un cambio

1. Crea una rama: `cambio/descripcion`.
2. Haz el cambio y súbelo. Vercel genera un link de vista previa para probarlo.
3. Abre un pull request. El workflow **ci** revisa la sintaxis y corre las pruebas.
4. Une el pull request a `main`. Vercel publica solo, y si hay migraciones nuevas, **db-migrate** las aplica en Neon.
5. Para versiones: `git tag v0.2.0 && git push --tags` y actualiza `APP_VERSION` en Vercel.

**Volver atrás:** Vercel → Deployments → versión anterior → **Promote to Production**.

## Desarrollo local

```bash
npm install
cp .env.example .env                       # completa los valores
export $(cat .env | xargs) && npm run migrate && npm run dev   # http://localhost:3000
TEST_DATABASE_URL=postgresql://...  npm test                   # nunca uses la base de producción
```

## Reglas de negocio

- Solo las ventas por **Boleta** descuentan stock de tienda, y nunca bajo 0. Kiosco y F12 no descuentan.
- **Cupón:** 10 % por unidad, con tope de $50.000 por unidad.
- **Meta mensual:** se reparte en partes iguales por semana (lunes a domingo, recortadas al mes). Al cerrar una semana, lo que sobró o faltó se reparte entre las que quedan.
- Los meses nunca se suman entre sí.
- Disponible y en devolución son contadores separados.
- Sin internet, cada cambio queda en una cola del celular con un id único y se envía al volver la señal, sin duplicarse.
