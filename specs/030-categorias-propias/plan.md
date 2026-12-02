# Plan · 030 Categorías propias

## Estado actual
- La API valida cada categoría contra el enum `SupplierCategory` en cuatro lugares (perfil y registro de proveedor, alta por la empresa, "¿Qué compras?" de la empresa). Los recursos ya muestran el texto crudo si no está en la lista.
- Hay dos selectores: `SdCategoryPicker` (ui, usado en Suppliers y Business) y los chips propios del registro de proveedor en la landing.

## Cambios por archivo

### API (`apps/api`)
- `Domain/Suppliers/Support/Categories.php` (nuevo): `normalize` (limpia, mapea a la lista, quita repetidas) y reglas de cada elemento.
- `SupplierProfileRules`, `OnboardSupplierRequest`, `UpdateCompanyRequest`, `UpdateSupplierProfileRequest` y `RegisterSupplierRequest`: usan las reglas nuevas y normalizan antes de validar.
- `CompanySupplierController` y `SupplierConnectionController`: la búsqueda por texto también mira las categorías.
- Pruebas Feature: normalización, aceptar y rechazar, tope de 6, búsqueda en ambos directorios.

### UI (`apps/web/projects/ui`)
- `SdCategoryPicker`: entradas `allowCustom` y `max`; muestra como chips las categorías de `value` que no están en `options`; "+ Otra categoría" con campo, Enter o botón para agregar, aviso de tope. Lógica de limpieza en `category-input.ts` con pruebas.
- Suppliers (perfil, `company-fields`) y Business (Mi empresa, alta de proveedor) activan `allowCustom`.

### Landing (`apps/web/projects/landing`)
- `supplier-signup-form.ts`: mismo "+ Otra categoría" con las mismas reglas (`signup-rules.ts`).

## Orden
API (T1–T2), UI (T3–T4), Landing (T5), revisión (T6).
