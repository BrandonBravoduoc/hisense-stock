# Seguridad (Fase 4 · versión corta)

## STRIDE

| Amenaza | Riesgo en esta app | Control |
|---|---|---|
| Suplantación | Alguien con el link entra sin ser del equipo | PIN obligatorio; token firmado con secreto del servidor y vencimiento de 30 días |
| Manipulación | Modificar ventas o stock con peticiones falsas | Toda escritura pasa por `/api/ops` con token válido; validación de tipos y rangos en el servidor; consultas parametrizadas |
| Repudio | No saber quién registró o anuló algo | Cada venta guarda vendedor, fecha de creación y de anulación; los movimientos quedan registrados |
| Divulgación | Exponer datos o credenciales | No se guardan datos personales; la URL de Neon y el PIN solo viven en variables de entorno de Vercel; HTTPS siempre |
| Denegación de servicio | Abuso de la API o fuerza bruta al PIN | Espera progresiva tras intentos de PIN fallidos; límite de 200 operaciones por envío |
| Elevación de privilegios | — | No hay roles: todos los usuarios tienen los mismos permisos |

## Acceso y secretos

- Variables de entorno en Vercel: `DATABASE_URL` (Neon), `APP_PIN` y `TOKEN_SECRET` (cadena aleatoria larga).
- Nada de esto va en el código ni en GitHub.
- Para cambiar el PIN, se edita `APP_PIN` en Vercel y se vuelve a desplegar. Para cerrar todas las sesiones, se cambia `TOKEN_SECRET`.

## OWASP Top 10 (lo que aplica)

- **A01 Control de acceso:** toda ruta, salvo `/api/login`, exige token.
- **A02 Fallas criptográficas:** HTTPS de Vercel; tokens HMAC-SHA256.
- **A03 Inyección:** consultas parametrizadas del driver de Neon; los datos se muestran con escape HTML, igual que en el artefacto.
- **A05 Mala configuración:** sin listar directorios; los secretos solo en el entorno.
- **A07 Autenticación:** PIN de al menos 6 dígitos y espera tras fallos.
- **A09 Registro:** los logs de funciones de Vercel quedan disponibles para revisar errores.

**Datos personales:** no aplica. Las descripciones de las ventas no deben llevar nombre, RUT ni teléfono de clientes, y así lo indicará el formulario.
