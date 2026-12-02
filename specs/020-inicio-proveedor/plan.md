# Plan · 020 Inicio del proveedor

## Estado actual
- `GET /supplier/dashboard` devuelve solo `invitations_pending` y `clients`.
- `features/home/home.ts` muestra 3 indicadores (uno calculado en cliente) y la lista de invitaciones.
- Business ya resuelve "Primeros pasos" (019) con ocultar en `localStorage`; se reutiliza el patrón.

## Decisiones
- **Éxito (%)** = ganadas / (ganadas + no seleccionadas) de las cotizaciones resueltas en los últimos 90 días. Sin resueltas, `null` y la tarjeta muestra "Sin datos".
- **Por cotizar** = solicitudes abiertas y antes de su fecha límite, sin cotización mía y sin haber declinado.
- **Cierran en 48 h** = subconjunto de "por cotizar" con `due_at` dentro de 48 h.
- **Órdenes por entregar** = órdenes del proveedor en estado Emitida, Aceptada o En proceso.
- **Requiere tu atención**: grupos en este orden fijo (invitaciones, por cotizar, capturadas por revisar, órdenes por aceptar); dentro de cada grupo, lo que vence primero arriba. Tope de 8.
- **Primeros pasos**: perfil completo (dirección y descripción), categorías elegidas, primera invitación aceptada, primera cotización enviada. Se calculan en el servidor; "Ocultar" vive en `localStorage` por proveedor.

## Cambios por archivo

### API (`apps/api`)
- `app/Domain/Suppliers/Actions/BuildSupplierDashboard.php` (nuevo): arma indicadores, atención y primeros pasos, siempre filtrado por el proveedor en sesión (CA-4).
- `SupplierPortalController::dashboard`: delega en la acción; conserva `invitations_pending` y `clients`.
- `tests/Feature/Suppliers/SupplierDashboardTest.php` (nuevo): indicadores, orden de atención, primeros pasos y aislamiento entre proveedores.

### Suppliers (`apps/web/projects/suppliers`)
- `portal.api.ts`: tipo `SupplierDashboard` completo.
- `features/home/attention.ts` (nuevo): etiquetas, ícono y enlace por tipo de elemento; pruebas.
- `features/home/home.ts`: 4 indicadores, "Requiere tu atención", "Primeros pasos" con ocultar; la sección de invitaciones pasa a ser parte de la atención.

## Orden
API (T1–T2), luego web (T3–T5), revisión visual (T6).
