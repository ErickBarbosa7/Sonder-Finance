# Plan · 033 Perfil de empresa en modo lectura

## Enfoque
Solo `apps/web/projects/business/src/app/features/company/company-page.ts` y su spec. Sin API.

## Cambios
- Dos señales `editingData` y `editingDirectory` (una por tarjeta). `form` sigue siendo uno solo y se envía completo en `save()`.
- Lectura: bloque `<dl>` con etiqueta y valor para cada dato; vacío → "Sin registrar".
- Botón "Editar" por tarjeta (solo si `canEdit()`); abre el `<fieldset>` actual de esa tarjeta.
- "Cancelar" restaura `form` con el valor cargado (`form.reset(valoresDelServidor)`) y cierra la edición.
- Al guardar con éxito, cerrar ambas ediciones y mostrar el aviso.
- Si hay errores del servidor, mantener la edición abierta.

## Pruebas
- `company-page.spec.ts`: lectura sin inputs (CA-1), vacío "Sin registrar" (CA-2), admin ve Editar y otro rol no (CA-3), Editar abre formulario con validaciones de 031 (CA-4), Cancelar descarta (CA-5), guardar vuelve a lectura (CA-6).
- Revisión manual a 390 px y 1440 px, claro y oscuro (CA-8).

## Riesgos
- La prueba de teléfono de la spec 031 en `company-page.spec.ts` debe abrir el modo edición primero.
- El PR #28 (031) toca el mismo archivo: esta rama parte de `feat/031-validacion-campos`.
