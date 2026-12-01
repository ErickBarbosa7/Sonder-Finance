# 008 · Plan

- Solo frontend: `apps/web/projects/business/src/app/features/sourcing/comparison-page.ts`.
- Sin cambios en `SourcingApi` ni en el backend.
- Estado local con signals: `filter` (all | best_price | fastest | selected | discarded), `query` (buscador) y `expanded` (id de cotización abierta).
- `visibleQuotes` = computed que filtra `c().quotations` por filtro y nombre; contadores calculados sobre la lista completa.
- Detalle por artículo de una fila: se arma desde `c().rows[].prices[quotation_id]`.
- Pruebas: spec de componente para filtros/contadores (CA-2) y expansión (CA-4); CA-6 de 005 cubierto por pruebas existentes de API.
