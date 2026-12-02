# Plan · 024 Clientes del proveedor

## Estado actual
- La página "Empresas" (`/invitaciones`) lista los vínculos con pestañas Mis clientes, Invitaciones, Descubrir y Enviadas (028).
- `GET /supplier/invitations` devuelve cada vínculo con su empresa y estado, sin cifras.
- No hay detalle por cliente.

## Decisiones
- **"Clientes" reemplaza a "Empresas"** en el menú y el título. Las pestañas quedan: Activos, Invitaciones, Anteriores (024) y, de la 028, Descubrir y Enviadas. Mis clientes de la 028 pasa a llamarse Activos.
- **Anteriores** = vínculos `rejected` o `removed` que empezó la empresa; lo que el proveedor pidió y le rechazaron sigue en Enviadas.
- `/invitaciones` se conserva como redirección a `/clientes?vista=invitaciones`: los avisos ya guardados usan esa ruta.
- **Cifras por cliente:** desde cuándo (respuesta a la invitación, o alta si no hay), solicitudes recibidas, cotizaciones ganadas y órdenes en curso (emitida, aceptada o en proceso).
- El detalle es `/clientes/:empresa` y solo existe si hay un vínculo con esa empresa; si no, 404 (CA-4).

## Cambios por archivo

### API (`apps/api`)
- `Domain/Suppliers/Actions/BuildSupplierClients.php` (nuevo): cifras de todos los clientes en pocas consultas agrupadas y el detalle de uno, siempre filtrado por el proveedor en sesión.
- `SupplierPortalController::invitations`: cada vínculo trae `stats` y `since`.
- `SupplierClientController` (nuevo): `show` con solicitudes y órdenes de esa empresa conmigo.
- `routes/api.php`: `GET /supplier/clients/{company}`.
- `BuildSupplierDashboard`: el aviso de invitación apunta a `/clientes?vista=invitaciones`.
- Pruebas Feature: cifras, detalle, anteriores y aislamiento (otra empresa, otro proveedor).

### Suppliers (`apps/web/projects/suppliers`)
- Menú: "Clientes" en Relación; rutas `/clientes`, `/clientes/:id` y la redirección de `/invitaciones`.
- `invitations-page.ts` pasa a `clients-page.ts` con las pestañas nuevas y la pestaña elegida en la URL (`vista`).
- `client-page.ts` (nuevo): cifras y listas de solicitudes y órdenes con enlaces directos.
- `clients.ts` (nuevo): agrupación por pestaña y texto de cifras, con pruebas.

### Documentación
- `docs/04-ux-ui.md`, `specs/README.md`.

## Orden
API (T1–T2), Suppliers (T3–T5), revisión visual (T6).
