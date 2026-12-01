# 006 · Plan técnico

## API
- Migración `create_order_tables`: `purchase_orders` (única por solicitud), `purchase_order_items`, `receipts`, `receipt_items`.
- Enums: `OrderStatus` (issued, accepted, in_progress, delivered, closed), `ReceiptStatus` (partial, complete).
- Actions en `Domain/Orders`: `IssueOrder` (desde cotización `selected` o compra directa; folio `OC-#####`; solicitud a `ordered`; notifica al proveedor), `RegisterReceipt` (valida pendiente; parcial deja la OC abierta; completa cierra OC y solicitud y notifica al solicitante), `RenderOrderPdf` (dompdf, vista `pdf/purchase-order`).
- Endpoints empresa (`PurchaseOrderController`): listar, crear, ver, PDF, registrar recepción. Solo owner, admin o buyer.
- Endpoints proveedor (`SupplierOrderController`): bandeja, detalle, avanzar estado un paso, PDF. 404 si la OC no es suya.
- `purchase_order_id` en solicitud y RFQ para enlazar con la OC.

## Business / Suppliers
- Business `features/orders`: lista con filtro por estado, detalle (avance, recibido vs. ordenado, recepciones, historial, PDF, modal de recepción), modal de compra directa en solicitud aprobada, botón "Generar orden de compra" en RFQ adjudicada.
- Suppliers `features/orders`: bandeja con "Por aceptar" resaltado, detalle con botón del siguiente paso y confirmación, PDF.

## Mobile
Fuera de esta spec.

## Pruebas
`tests/Feature/Orders/PurchaseOrderTest.php`: CA-1 a CA-7, RN-1, RN-3, RN-4, RN-5, RN-6, aislamiento por empresa y por proveedor.
Web: `orders.api.spec.ts` en Business (porcentaje recibido) y Suppliers (pasos del proveedor).
