# Plan · 035 Despliegue a producción

## API (`apps/api`)
- `docker/Dockerfile.prod`: PHP 8.5 CLI, `composer install --no-dev --optimize-autoloader`, `php artisan config:cache route:cache view:cache` al arrancar, servidor en el puerto `$PORT`.
- `docker/entrypoint.sh`: espera la base, corre `php artisan migrate --force` y arranca. Sin seeders.
- `config/cors.php`: orígenes desde `CORS_ALLOWED_ORIGINS` (lista separada por comas).
- `.env.example`: bloque de producción (`APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `FRONTEND_URL`, `SUPPLIERS_URL`, `LANDING_URL`, `DB_*`/`DATABASE_URL`, `MAIL_*` de Brevo, `CORS_ALLOWED_ORIGINS`, `LOG_CHANNEL=stderr`).
- `render.yaml`: servicio web Docker y base PostgreSQL; secretos marcados `sync: false`.
- Revisar que los enlaces de correo usen `config('app.*_url')`.

## Web (`apps/web`)
- `environment.production.ts` por app (landing, Business, Suppliers) y `fileReplacements` en la configuración `production` de `angular.json`.
- `netlify.toml` por app (o uno por sitio con `ng build <app>`), con redirección a `index.html`.

## Mobile (`apps/mobile`)
- Documentar `flutter build apk --release --dart-define=API_URL=…` y la firma.

## Documentación
- `docs/07-despliegue.md`: orden (base → API → webs → correo → mobile), variables, verificación y reversa; enlazar desde `README.md`.

## Pruebas
- API: construir la imagen de producción en local y comprobar `/up`, migraciones sin seeders y CORS (origen permitido y no permitido).
- Web: `ng build` de las tres apps en producción sin referencias a `localhost` en `dist`.
- Lista de verificación posterior al despliegue en el documento.

## Riesgos
- Las URLs finales dependen del nombre de los sitios; se dejan como valores a completar en un solo lugar por app.
- Render gratuito duerme el servicio tras inactividad; se documenta.
