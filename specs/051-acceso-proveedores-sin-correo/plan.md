# 051 · Plan técnico

## API
- Sin migración: `users.must_change_password` ya existe (047).
- Extraer de `ManageCompanyMember::assignPassword` la lógica compartida (generar, hash, `email_verified_at`, bandera, borrar tokens y tokens de reset, registro) a una clase reutilizable; 047 y 051 la usan.
- Empresa: `POST /suppliers/{supplier}/password` en `CompanySupplierController` (`admin`/`buyer`; 404 si `onboarded_by_company_id` no es la empresa activa; 409 si ya hay acceso).
- Proveedor: `POST /supplier/team/{user}/password` en `SupplierTeamController` (equipo del proveedor activo).
- Login: `MeResource` ya expone `must_change_password`; el bloqueo de rutas de 047 se aplica también al portal de proveedores.
- Registro de auditoría: igual que 047, sin guardar la contraseña.

## Business / Suppliers
- Business `features/suppliers`: botón y modal en la tarjeta pendiente (reutilizar el modal de 047).
- Suppliers `features/team`: botón y modal por persona pendiente.
- Suppliers: pantalla "Crea tu contraseña" y guard que redirige mientras `must_change_password` sea true (misma pieza de `ui` que 047).

## Pruebas
`tests/Feature/Suppliers/MemberAccessTest.php` (CA-1 a CA-10, RN-2, aislamiento por empresa). Web: modal y guard en Suppliers.
