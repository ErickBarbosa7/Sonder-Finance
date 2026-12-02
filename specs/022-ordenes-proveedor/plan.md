# Plan · 022 Órdenes y entregas del proveedor

## Estado actual
- API: `SupplierOrderController` lista, muestra, avanza un paso (aceptar, en proceso, entregada) y descarga el PDF. La línea de tiempo ya trae quién hizo cada paso y un comentario.
- `PurchaseOrderResource` ya devuelve `received_quantity` y `pending_quantity` por artículo y, si se cargan, las recepciones.
- Suppliers: lista con búsqueda y detalle con historial, PDF y botón del siguiente paso.

## Decisiones
- **Fecha comprometida** = fecha de emisión + `delivery_days`; se calcula en el cliente (sin columna nueva). Sin `delivery_days` no se muestra.
- **Filtros:** Nuevas = emitida; En proceso = aceptada o en proceso; Entregadas = entregada; Cerradas = cerrada.
- **Nota de entrega:** opcional, hasta 300 caracteres. Se guarda como comentario del paso "Entregada" en el historial, que la empresa ya ve en su línea de tiempo, y se agrega al aviso que recibe.
- La recepción parcial ya queda en el historial como "Recepción parcial registrada"; no hace falta estado nuevo.

## Cambios por archivo

### API (`apps/api`)
- `SupplierOrderController::advance`: acepta `note` (nullable, máx. 300), solo con `delivered`; lo pasa a `transitionTo` y lo suma al aviso.
- `SupplierOrderController::find`: carga `receipts.items` y `receipts.receiver` (solo de órdenes de este proveedor).
- Pruebas Feature: nota de entrega visible para la empresa, nota rechazada si excede 300 o si no es entrega, recepciones y faltantes visibles, y aislamiento entre proveedores.

### Suppliers (`apps/web/projects/suppliers`)
- `orders.api.ts`: tipos de recepciones; `ORDER_FILTERS`, `orderFilterOf`, `promisedAt`; `advance` con nota.
- `orders-page.ts`: chips con contador, combinados con la búsqueda; fecha comprometida en cada renglón, marcada si ya pasó y no se entregó.
- `order-page.ts`: modal de entrega con nota; tabla con Recibido y Falta por artículo; bloque "Lo que registró {empresa}" con las recepciones.
- Pruebas unitarias de filtros, fecha comprometida y faltantes.

## Orden
API (T1–T2), Suppliers (T3–T5), revisión visual (T6).
