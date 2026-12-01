# 007 · Plan técnico

## API
- Migración `create_notifications_table` (tabla estándar de Laravel, `data` en `jsonb`).
- `App\Support\Notifications\AppNotification`: canal `database` siempre; `mail` solo con `withMail()` (RN-1, RN-2). Guarda `kind`, `title`, `body`, `app` (business/suppliers), `path` y `company_id`.
- Reemplaza `SourcingMail` e `InvitedBySupplierCompany`.
- Eventos nuevos: solicitud enviada (`CreatePurchaseRequest`, RN-3), aprobada/rechazada (`PurchaseRequestController`), OC aceptada/entregada (`SupplierOrderController`).
- `NotificationController`: listar (no leídas primero, 30 máx.), marcar una, marcar todas. Business filtra por empresa activa; `/supplier/notifications` filtra por app (CA-4).

## Business / Suppliers
- `ui`: `SdNotificationBell` (contador, panel, polling 60 s, navegación al tocar). `SdShell` la muestra con `notificationsEndpoint`.

## Mobile
Fuera de esta spec.

## Pruebas
`tests/Feature/Notifications/NotificationTest.php`: CA-1 (tabla completa y RN-3), CA-2, CA-3, CA-4.
Web: `notification-bell.spec.ts` (contador).
