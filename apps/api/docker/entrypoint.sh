#!/bin/sh
# Spec 035 · CA-1 y CA-2: migra, cachea y arranca. Solo siembra datos demo si se pide (spec 050).
set -e

PORT="${PORT:-8080}"
sed -ri "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

cd /var/www/html
php artisan migrate --force
# Spec 050: siembra única y opcional. Exige las dos variables y una contraseña fija; si ya existe, no hace nada.
# Después de la primera siembra deja DEMO_SEED_ON_BOOT=false.
if [ "${DEMO_SEED_ON_BOOT:-false}" = "true" ]; then
  if [ "${DEMO_SEED_ENABLED:-false}" = "true" ] && [ -n "${DEMO_SEED_PASSWORD:-}" ]; then
    # DEMO_SEED_FRESH=true borra solo lo demo y lo recrea (útil para cambiar la contraseña).
    FRESH=""
    [ "${DEMO_SEED_FRESH:-false}" = "true" ] && FRESH="--fresh"
    php artisan sonder:demo-seed --hide-password $FRESH || echo "Siembra demo omitida (ya existe o falló); el arranque continúa."
  else
    echo "DEMO_SEED_ON_BOOT=true requiere DEMO_SEED_ENABLED=true y DEMO_SEED_PASSWORD; no se siembra."
  fi
fi

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan storage:link >/dev/null 2>&1 || true

# Worker de la cola: los correos salen aquí, no dentro de la petición.
# Se reinicia solo si termina (por ejemplo, al llegar a --max-time).
( while true; do php artisan queue:work --tries=3 --backoff=30 --max-time=3600 --sleep=3 || true; sleep 2; done ) &

# Tareas programadas (por ejemplo, la purga de notificaciones leídas): se revisan cada minuto.
( while true; do php artisan schedule:run >/dev/null 2>&1 || true; sleep 60; done ) &

exec "$@"
