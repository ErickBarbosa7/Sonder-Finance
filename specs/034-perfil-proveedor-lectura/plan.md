# Plan · 034 Perfil del proveedor en modo lectura

## Enfoque
Solo `apps/web/projects/suppliers/src/app/features/portal/profile-page.ts` y un spec nuevo. `company-fields.ts` queda igual.

## Cambios
- Señal `editing`. Si es `false`, bloque `<dl>` con etiqueta y valor; vacío → "Sin registrar".
- Botón "Editar" en la cabecera de la tarjeta (slot `cardActions`).
- Si `editing` es `true`, el formulario actual con "Cancelar" y "Guardar cambios".
- `cancel()` restaura `form` con los datos cargados y cierra la edición.
- `save()` con éxito: `profile.reload()`, `editing.set(false)` y aviso.
- Categorías: etiquetas de `profile.categories`.

## Pruebas
- `profile-page.spec.ts` nuevo: lectura sin campos (CA-1), vacío "Sin registrar" (CA-2), Editar visible (CA-3), Editar abre el formulario (CA-4), Cancelar descarta (CA-5), guardar vuelve a lectura (CA-6).
- Revisión manual a 390 px y 1440 px, claro y oscuro (CA-7).

## Riesgos
- Esta rama parte de la de 033 (que parte de 031) para no chocar con `company-fields.ts`.
