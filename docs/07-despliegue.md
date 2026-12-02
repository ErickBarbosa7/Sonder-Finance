# 07 · Despliegue a producción

Spec: [`035-despliegue`](../specs/035-despliegue/spec.md). Nada de esto se ejecuta solo: cada paso lo hace Erick.

## Dónde vive cada pieza

| Pieza | Plataforma | Notas |
|-------|-----------|-------|
| API Laravel | Render, servicio web Docker | `apps/api/docker/Dockerfile.prod` |
| Base de datos | PostgreSQL de Render | Se conecta con `DB_URL` |
| Landing, Business, Suppliers | Netlify, tres sitios | Base directory `apps/web` |
| Correo | Brevo (SMTP) | Solo variables de entorno |
| Mobile | APK firmado | Sin tienda de aplicaciones |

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
| `CORS_ALLOWED_ORIGINS` | URLs de los tres sitios, separadas por comas |
| `DB_URL` | La pone Render desde `sonder-db` |
| `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS` | De Brevo |

- Comprobación de salud: `/up`.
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

## 4. Mobile

```
cd apps/mobile
flutter build apk --release --dart-define=API_URL=https://sonder-api-kt86.onrender.com/api/v1
```

El APK queda en `build/app/outputs/flutter-apk/app-release.apk`. Se instala a mano (hay que permitir orígenes desconocidos). La firma de producción necesita un keystore propio, que no va al repositorio.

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
- [ ] La base no tiene datos de demostración.
- [ ] Ninguna URL de producción contiene `localhost`.
