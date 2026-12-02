# Plan · 028 Conexión entre empresas y proveedores en ambos sentidos

## Decisión de modelo
`company_supplier` ya tiene una fila única por pareja (`unique(company_id, supplier_id)`). Se reutiliza esa fila: una solicitud del proveedor es un vínculo en estado nuevo `requested`; aceptar lo pasa a `active` (igual que 004), rechazar a `rejected`. Así RN-2 y CA-7 (una sola abierta por pareja) salen de la restricción existente.

## Estado actual
- `LinkStatus`: invited, active, rejected, removed. `InviteSupplier` ya maneja los cuatro casos de la empresa.
- `companies` no tiene ciudad ni datos públicos. `PUT /company` actualiza la empresa.
- El directorio de proveedores (`/supplier-directory`) es solo de empresa a proveedor.

## Cambios por archivo

### API (`apps/api`)
- Migración `add_discovery_to_companies_and_links`:
  - `companies`: `city` (nullable), `directory_visible` (bool, default false), `directory_description` (string 300, nullable), `directory_categories` (json, default `[]`).
  - `company_supplier`: `initiated_by` (string 10, default `company`), `request_message` (string 300, nullable).
- `LinkStatus`: caso `Requested`.
- `Domain/Suppliers/Actions/RequestConnection.php` (nuevo): valida visibilidad, vínculo previo, invitación abierta, 30 días tras rechazo y tope de 10 pendientes; crea la fila `requested` y notifica a admins y compradores.
- `Domain/Suppliers/Actions/RespondConnectionRequest.php` (nuevo): aceptar (pasa a `active`) o rechazar; notifica al proveedor.
- `Domain/Suppliers/Actions/CancelConnectionRequest.php` (nuevo): el proveedor retira una solicitud pendiente.
- `SupplierPortalController`: `companyDirectory`, `requestConnection`, `requests` (enviadas) y `cancelRequest`; `invitations` excluye `requested`.
- `CompanySupplierController`: `requests` (recibidas), `accept`, `reject`; roles admin y buyer. Auditar `index`, `directory` y `CreateRfq` para que `requested` no cuente como proveedor ni como invitado.
- `CompanyController` y `UpdateCompanyRequest`: `city`, `directory_visible` (solo admin), `directory_description`, `directory_categories`.
- `routes/api.php`: rutas de arriba bajo `supplier/` y bajo el grupo de empresa.
- Pruebas Feature: una por CA, más aislamiento en ambos sentidos (CA-8).

### Business (`apps/web/projects/business`)
- Configuración de la empresa: tarjeta "Visible para proveedores" con interruptor (solo admin), ciudad, categorías que compra y descripción de 300 caracteres.
- Proveedores: pestaña "Solicitudes" con contador, perfil básico, mensaje y Aceptar o Rechazar.

### Suppliers (`apps/web/projects/suppliers`)
- `portal.api.ts`: tipos y llamadas nuevas.
- `invitations-page.ts` (Empresas): pestañas Mis clientes, Invitaciones recibidas, Descubrir y Enviadas con la plantilla 026.
- Descubrir: búsqueda por nombre, ciudad o categoría; botón "Pedir conexión" con modal de mensaje.
- Enviadas: estados Pendiente, Aceptada, No aceptada, Cancelada; cancelar pendientes.
- Notificaciones: tipos `connection_requested` y `connection_answered`.

### Documentación
- `docs/04-ux-ui.md` y `specs/README.md`.

## Orden
API (T1–T5), Business (T6–T7), Suppliers (T8–T10), revisión visual (T11).

## Riesgos
- Cualquier consulta que asuma que toda fila de `company_supplier` es invitación o vínculo debe ignorar `requested`; se audita y se prueba.
- `directory_categories` reutiliza `SupplierCategory` para no duplicar el catálogo.
