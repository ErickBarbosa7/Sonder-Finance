# Plan · 026 Plantilla visual de Supplier

## Cambios por archivo

### `apps/web/projects/ui`

- `src/lib/layout/list-toolbar.ts`: `SdListToolbar` con búsqueda (`model`), etiqueta accesible, contador y proyecciones `[toolbarFilters]` y `[toolbarActions]`.
- `src/lib/layout/record-list.ts`: `SdRecordList` (contenedor con borde y separadores) y `SdRecordRow` (ícono, empresa·folio, título, meta, contenido final, enlace completo).
- `src/lib/layout/detail-frame.ts`: `SdDetailFrame` con regreso, encabezado proyectado, cuerpo principal y panel lateral opcional.
- `src/public-api.ts`: exportar los tres componentes.
- Pruebas: `list-toolbar.spec.ts`, `record-list.spec.ts`, `detail-frame.spec.ts`.

### `apps/web/projects/suppliers`

- `src/app/core/app-layout.ts`: grupos Principal, Relación y Cuenta; Configuración visible.
- `src/app/features/rfqs/rfqs-page.ts`, `orders/orders-page.ts`, `portal/invitations-page.ts`: barra de búsqueda, contador y renglones con `SdRecordRow`.
- `src/app/features/rfqs/rfq-page.ts`, `orders/order-page.ts`: `SdDetailFrame` con regreso y encabezado.
- Pruebas nuevas para la plantilla en `projects/suppliers/src/app/core/app-layout.spec.ts` y pruebas de lista con datos simulados.

### Documentación

- `docs/04-ux-ui.md`: sección "Plantilla Suppliers" con las reglas de lista, detalle y estados.

## Orden

1. Componentes de `ui` con sus pruebas.
2. Exportarlos y comprobar build de la librería.
3. Menú de Suppliers.
4. Migrar las tres listas.
5. Migrar los dos detalles.
6. Documentar y verificar.

## Decisiones técnicas

- Los componentes son aditivos: no se modifica el marcado de `SdShell`, `SdPageHeader`, `SdCard` ni `sonder.css`.
- `SdRecordRow` acepta `link` y renderiza un ancla contenedora; sin `link` renderiza contenido estático.
- La búsqueda es un `model<string>` y el filtrado es inmediato en el cliente sobre los datos ya cargados.
- `SdDetailFrame` recibe `aside` booleano; sin panel lateral usa una sola columna.
- Los filtros por estado se proyectan y quedan sin cablear hasta 021.

## Verificación

- `npm test -- --project=ui`
- `npm test -- --project=suppliers`
- `npm test` completo para descartar regresión de Business y Landing.
- `npm run build -- --project=suppliers`
- Revisión manual a 390 px y 1440 px, claro y oscuro.
