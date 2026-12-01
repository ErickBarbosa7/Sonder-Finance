# 005 · Plan técnico

## API
- Migración `create_sourcing_tables`: `rfqs`, `rfq_invites`, `quotations`, `quotation_items`. Todas con `company_id`.
- Enums: `RfqStatus` (open, awarded, cancelled), `InviteStatus` (invited, viewed, quoted, declined), `QuotationStatus` (submitted, selected, discarded).
- Actions en `Domain/Sourcing`: `CreateRfq` (folio `RFQ-#####`, solicitud a `in_sourcing`, solo proveedores con vínculo activo), `SubmitQuotation` (totales, IVA 0/8/16, bloqueo por fecha límite con 409), `BuildComparison` (matriz, badges, diferencia contra mejor total), `AwardRfq`.
- Notificaciones por correo: `SourcingMail`.
- Endpoints empresa (`RfqController`): listar, crear, ver comparación, adjudicar, cancelar. Solo owner, admin o buyer.
- Endpoints proveedor (`SupplierRfqController`): bandeja, detalle (marca `viewed`), enviar cotización, declinar. 404 si no está invitado.

## Business / Suppliers
- Business `features/sourcing`: `rfqs-page` (lista con filtro por estado), `new-rfq-modal` (desde detalle de solicitud aprobada), `comparison-page` (tarjetas resumen, matriz artículos × proveedores, confirmación de adjudicación, cancelar).
- Suppliers `features/rfqs`: `rfqs-page` (bandeja con fecha límite), `rfq-page` (formulario por artículo, totales en vivo, confirmación de envío, declinar, estado cerrado).

## Mobile
Sin alcance en esta spec.

## Pruebas
`tests/Feature/Sourcing/RfqTest.php`:
- CA-1 creates RFQ from approved request…
- CA-2 supplier sees RFQ items without competitors…
- CA-3 submits quotation computing totals
- CA-4 blocks quotes after due date
- CA-5 returns 404 to suppliers not invited
- CA-6 builds comparison with badges and diffs without auto selection
- CA-7 awards a quotation discarding the rest and notifies all
- CA-8 supplier can decline
- CA-9 only invites active linked suppliers
- CA-10 cancelling RFQ returns request to approved
- RN-3 y RN-4, aislamiento por empresa.
Web: `rfqs.api.spec.ts` (Suppliers).
