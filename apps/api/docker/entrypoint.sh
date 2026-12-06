#!/bin/sh
# Spec 035 · CA-1 y CA-2: migra (nunca siembra datos), cachea y arranca.
set -e

PORT="${PORT:-8080}"
sed -ri "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

cd /var/www/html
php artisan migrate --force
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
