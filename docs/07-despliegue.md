# 07 · Despliegue a producción

Spec: [`035-despliegue`](../specs/035-despliegue/spec.md). Nada de esto se ejecuta solo: cada paso lo hace Erick. La publicación de la app móvil en Google Play se rige por [`040-publicacion-play-store`](../specs/040-publicacion-play-store/spec.md) y [`08-publicacion-play-store.md`](08-publicacion-play-store.md).

## Dónde vive cada pieza

| Pieza | Plataforma | Notas |
|-------|-----------|-------|
| API Laravel | Render, servicio web Docker | `apps/api/docker/Dockerfile.prod` |
| Base de datos | PostgreSQL de Render | Se conecta con `DB_URL` |
| Landing, Business, Suppliers | Netlify, tres sitios | Base directory `apps/web` |
| Correo | Brevo (SMTP) | Solo variables de entorno |
| Mobile | Google Play (AAB) | Ver [`08-publicacion-play-store.md`](08-publicacion-play-store.md) |

## Orden

1. **PR `develop` → `main`** y tag (`v0.7.0`). Se despliega desde `main`.
2. **Base y API en Render**: Blueprint con `render.yaml` (crea `sonder-db` y `sonder-api`). Captura las variables marcadas `sync: false`.
3. **Netlify**: crea tres sitios desde el mismo repositorio.
4. **Correo en Brevo**: verifica el remitente y copia el login y la llave SMTP a Render.
5. **Mobile**: compila el APK apuntando a la API.
6. **Lista de verificación** (al final de este documento).

La API arranca con migraciones y **nunca** siembra datos. La primera cuenta se crea desde el registro de la landing.

## 1. API en Render

Variables (ver `apps/api/.env.example`, bloque de producción):

| Variable | Valor |
|----------|-------|
| `APP_KEY` | `php artisan key:generate --show` (en local) |
| `APP_URL` | URL pública de la API, `https://sonder-api-kt86.onrender.com` |
| `FRONTEND_URL` | URL del sitio de Business |
| `SUPPLIERS_URL` | URL del sitio de Suppliers |
| `LANDING_URL` | URL del sitio de Landing |
| `SUPPORT_EMAIL` | Buzón que recibe las solicitudes de eliminación de cuenta |
| `CORS_ALLOWED_ORIGINS` | URLs de los tres sitios, separadas por comas |
| `DB_URL` | La pone Render desde `sonder-db` |
| `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS` | De Brevo |

- Comprobación de salud: `/up`.
- `SUPPORT_EMAIL` debe ser un buzón real: ahí llegan las solicitudes de eliminación de cuenta.
- Los enlaces de los correos usan `FRONTEND_URL` y `SUPPLIERS_URL`. Si están mal, las invitaciones apuntan a un sitio que no existe.
- **Archivos subidos** (PDF y fotos de cotizaciones): el disco de Render gratuito se borra en cada despliegue. Para conservarlos hay que añadir un disco persistente de Render (de pago) o mover `FILESYSTEM_DISK` a un almacenamiento externo. Hoy no está resuelto.
- El plan gratuito de Render duerme el servicio tras 15 minutos sin tráfico: la primera petición tarda ~1 minuto.

## 2. Webs en Netlify

Tres sitios, todos con **Base directory** `apps/web`. El comando y la carpeta se definen en el panel (el `netlify.toml` solo trae Node 22 y la redirección a `index.html`):

| Sitio | Build command | Publish directory |
|-------|---------------|-------------------|
| landing | `npx ng build landing` | `dist/landing/browser` |
| business | `npx ng build business` | `dist/business/browser` |
| suppliers | `npx ng build suppliers` | `dist/suppliers/browser` |

Las URLs de producción están en `projects/<app>/src/environments/environment.production.ts`. Si los nombres de los sitios no son los de ejemplo (`sonder-live` (landing), `sonder-business`, `sonder-suppliers`, `sonder-api`), **cámbialos ahí y en `CORS_ALLOWED_ORIGINS`** antes de construir.

## 3. Correo (Brevo)

`MAIL_HOST=smtp-relay.brevo.com`, `MAIL_PORT=587`, `MAIL_SCHEME=smtp`. El remitente (`MAIL_FROM_ADDRESS`) debe estar verificado en Brevo. Gratis hasta 300 correos al día.

## Datos de demostración (opcional)

Producción arranca **sin** datos demo. Para probar el flujo completo en los sitios de Netlify se cargan con un comando explícito; nunca se ejecuta durante el despliegue.

```
php artisan sonder:demo-seed
```

- Protección: con `APP_ENV=production` el comando exige `DEMO_SEED_ENABLED=true` en Render o el flag `--force`, que además pide confirmación. No dejes la variable activa de forma permanente.
- **Sin shell (plan free de Render):** en el servicio `sonder-api` define `DEMO_SEED_ENABLED=true`, `DEMO_SEED_PASSWORD=<clave>` y `DEMO_SEED_ON_BOOT=true`, y haz deploy. El arranque corre `sonder:demo-seed --hide-password` una sola vez (si ya existen, no hace nada) y no escribe la clave en los logs. **Después de sembrar, regresa `DEMO_SEED_ON_BOOT` y `DEMO_SEED_ENABLED` a `false`.** Si los datos ya existen, no cambia nada ni la contraseña: para recrearlos con otra clave agrega `DEMO_SEED_FRESH=true` (borra solo lo demo) y quítala después. Si falta alguna variable, no siembra y lo avisa en el log.
- Recrear: `php artisan sonder:demo-seed --fresh` borra solo los registros demo (RFC y correos `@demo.sonder.mx` fijos) y los vuelve a crear.
- No envía correos reales: fuerza el mailer `array` y la cola `sync`; las notificaciones in-app sí se crean.
- La contraseña no está en el repositorio: usa `DEMO_SEED_PASSWORD` si la defines o genera una al azar en cada siembra. Se imprime una sola vez, junto con la tabla de accesos, al terminar; el detalle está en `specs/050-seeder-demo-produccion/spec.md`.
- Para limpiar sin volver a sembrar, borra las empresas y proveedores cuyos RFC están en `apps/api/database/seeders/ShowcaseData.php` y los usuarios `@demo.sonder.mx`; el resto se elimina en cascada.

## Sesión (spec 051)

Los tokens vencen por inactividad y por duración máxima. Ajusta `SESSION_IDLE_MINUTES` (480 por defecto) y `SESSION_MAX_DAYS` (7 por defecto) en Render; `0` desactiva el límite. Al desplegar, los tokens ya emitidos quedan sujetos a las mismas reglas, así que quien lleve más de 7 días con sesión abierta tendrá que entrar de nuevo. Corre la migración (`users.preferences`).

## 4. Mobile

La app se publica en **Google Play** como Android App Bundle (AAB). El paso a paso completo está en [`08-publicacion-play-store.md`](08-publicacion-play-store.md).

```
cd apps/mobile
flutter build appbundle --release \
  --dart-define=API_URL=https://sonder-api-kt86.onrender.com/api/v1 \
  --dart-define=LANDING_URL=https://sonder-live.netlify.app
```

El AAB queda en `build/app/outputs/bundle/release/app-release.aab`. Requiere `apps/mobile/android/key.properties` con el keystore de producción (no va al repositorio).

Para instalar sin tienda (pruebas), también puedes generar un APK:

```
flutter build apk --release --dart-define=API_URL=https://sonder-api-kt86.onrender.com/api/v1
```

El APK queda en `build/app/outputs/flutter-apk/app-release.apk`. Se instala a mano (hay que permitir orígenes desconocidos).

## Copias de seguridad y reversa

- Base: activa las copias de Render (plan de pago) o corre `pg_dump` a mano antes de cada versión con migraciones.
- Reversa de las webs: en Netlify, "Publish deploy" de un despliegue anterior.
- Reversa de la API: en Render, "Rollback" al despliegue anterior. Las migraciones no se revierten solas: revisa que la nueva versión sea compatible hacia atrás.

## Lista de verificación después de desplegar

- [ ] `https://<api>/up` responde 200.
- [ ] La landing abre y el modal de acceso funciona.
- [ ] Crear una cuenta de empresa y entrar a Business.
- [ ] Recargar una ruta interna (por ejemplo `/empresa`) no da 404.
- [ ] Invitar a una persona: el correo llega y el enlace abre el sitio correcto.
- [ ] Sin errores de CORS en la consola del navegador.
- [ ] La base no tiene datos de demostración, salvo que se hayan sembrado a propósito con `sonder:demo-seed`.
- [ ] Ninguna URL de producción contiene `localhost`.
- [ ] `https://<landing>/privacidad` y `https://<landing>/eliminar-cuenta` cargan.
- [ ] La API recibe `POST /api/v1/account-deletion-requests` y `SUPPORT_EMAIL` está configurado.
- [ ] El AAB está firmado con el keystore de producción y apunta a la API de producción.
- [ ] Versión enviada a Google Play (prueba cerrada o producción).
