# 046 · Plan técnico

## API
- Migración: `purchase_orders.supplier_id` y `folio` nullable; índice único de folio conserva nulos (Postgres permite varios).
- `OrderStatus::Draft`: `draft` → `issued`; `isOpen` y etiqueta "Borrador". Revisar toda consulta que agrupa por estado.
- `IssueOrder`: `saveDraft` (sin folio, sin notificación, sin cambiar la solicitud), `updateDraft`, `issueDraft(order, supplier_id)` (valida proveedor `active`, asigna folio con `Folio::next`, pasa a `issued`, solicitud a `ordered`, notifica), `deleteDraft`. `abort_if` de una orden por solicitud cuenta borradores.
- Endpoints en `PurchaseOrderController`: `POST /orders/draft`, `PATCH /orders/{id}`, `POST /orders/{id}/issue`, `DELETE /orders/{id}` (solo `draft`). Solo owner, admin o buyer.
- Proveedor: `SupplierOrderController` excluye `draft`. `RenderOrderPdf` rechaza borradores.
- `ManageCompanySupplier::openWork` cuenta borradores asignados.

## Business
- `DirectOrderModal`: proveedor opcional para guardar; botones "Guardar borrador" y "Emitir"; botón "Registrar proveedor" que abre `OnboardSupplierModal` y preselecciona el nuevo (`saved` emite el proveedor creado).
- Órdenes: etiqueta "Borrador", sin folio, filtro por estado. Detalle de borrador editable con "Emitir" y "Eliminar borrador".
- `OnboardSupplierModal.saved` devuelve el id; `POST /suppliers` ya lo responde.

## Pruebas
`tests/Feature/Orders/DraftOrderTest.php`: CA-4 a CA-11, RN-2, RN-3, RN-4. Web: spec de `DirectOrderModal` (CA-1 a CA-3).
