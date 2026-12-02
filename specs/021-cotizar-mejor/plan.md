# Plan · 021 Cotizar más fácil

## Estado actual (ya existe)
- `SupplierRfqController` y `SubmitQuotation`: envío, rechazo y corrección **solo** de cotizaciones capturadas por compras (012).
- Notas por artículo y nota general ya viajan en el payload y se guardan.
- `rfqs-page.ts`: búsqueda y fecha límite. `rfq-page.ts`: formulario y modal de confirmación ("Una vez enviada no podrás modificarla").

## Cambios por archivo

### API (`apps/api`)
- Migración `add_revised_at_to_quotations`: `revised_at` timestamp nullable (CA-5).
- `Domain/Sourcing/Actions/SubmitQuotation.php`: permitir corregir cualquier cotización propia en estado `Submitted` mientras `Rfq::isAcceptingQuotes()`; guardar `revised_at`; historial "{proveedor} corrigió su cotización"; notificar a compras (CA-5).
- `SupplierRfqController`: exponer `revised_at` y `can_revise` en `summary` y `show`; resultado `selected`/`discarded` sin datos de otros proveedores (CA-6, RN-1).
- Business (`RfqController`/`BuildComparison`): incluir `revised_at` y notas por artículo en la comparación (CA-3, CA-5).
- Pruebas Feature: corregir cotización propia abierta, rechazo tras fecha límite, historial, y que el resultado no filtre datos ajenos.

### Suppliers (`apps/web/projects/suppliers`)
- `rfqs.api.ts`: tipos `revised_at`, `can_revise`; `supplierRfqState` añade "Corregida".
- `rfqs-page.ts`: filtros Por cotizar, Enviadas, Ganadas, No seleccionadas, Cerradas con contadores, combinados con la búsqueda (CA-1).
- `rfqs/quote-draft.ts` (nuevo): guarda y recupera borrador en `localStorage` por RFQ y usuario; limpia al enviar (CA-2).
- `rfq-page.ts`: aviso "Recuperamos tu borrador"; resumen previo al envío con subtotal, IVA, total, entrega, pago y vigencia; botón "Corregir cotización" mientras `can_revise`; bloque de resultado "¡Ganaste!" / "No seleccionada" (CA-2 a CA-6).

### Business (`apps/web/projects/business`)
- `comparison-page.ts` y `sourcing.api.ts`: mostrar notas por artículo y etiqueta "Corregida · fecha" (CA-3, CA-5).

## Orden
API primero (T1–T3), luego Suppliers, al final Business. Cada tarea con su prueba.

## Riesgos
- Al corregir, la cotización se actualiza en sitio (mismo id) para no romper una comparación abierta.
- `localStorage` puede estar bloqueado: el borrador es opcional y nunca rompe el formulario.
