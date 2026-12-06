# 048 · Plan técnico

## API
- Enum `NotificationGroup` (`action`, `info`) y método `NotificationKind::group()` (o mapa en el enum de tipos) con la asignación de RN-1. `AppNotification` guarda `group` en `data`.
- `NotificationController::index`: parámetros `group`, `status`, `per_page` (tope en config), paginado; `meta.unread_action` y `meta.unread`. ETag actual se conserva.
- `POST /notifications/read-by-path` (`path`): marca leídas las del recurso (CA-5), con alcance de usuario y empresa.
- Job diario `PurgeReadNotifications` en `routes/console.php`; días en `config/sonder.php` (`NOTIFICATION_RETENTION_DAYS`, default 90, en `.env.example`).
- Filas antiguas sin `group`: se calcula por `kind` al leer.

## ui / Business / Suppliers
- `SdNotificationBell`: contador solo de acción, pestañas, 8 recientes, "Ver todas".
- Página `/notificaciones` compartida en `ui` (filtros, paginación, marcar todas); ruta en Business y Suppliers.
- Servicio `markPathRead(path)` llamado por las pantallas de solicitud, RFQ y orden al cargar.

## Pruebas
`tests/Feature/Notifications/`: CA-1 a CA-7 y CA-9, retención, aislamiento. Web: `notification-bell.spec.ts` actualizado, spec de la página.
