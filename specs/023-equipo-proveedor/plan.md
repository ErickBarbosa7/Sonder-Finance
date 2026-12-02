# Plan · 023 Equipo del proveedor

## Estado actual
- Un proveedor puede tener varios usuarios (`supplier_user`), pero un usuario solo pertenece a un proveedor (`user_id` único). Hoy solo se crea uno al registrarse o cuando una empresa lo da de alta.
- Todo lo del portal ya se filtra por el proveedor, no por la persona: todas ven lo mismo (CA-2).
- Los avisos usan `$supplier->users`: llegarían a personas desactivadas si existieran.
- No hay forma de invitar, desactivar ni ver al equipo.

## Decisiones
- Sin roles: cualquier persona activa del proveedor puede invitar y desactivar (los permisos por persona están fuera de alcance).
- Una persona que ya tiene cuenta en Sonder (de empresa o de otro proveedor) no se puede invitar: se le avisa que ese correo ya está en uso.
- Desactivar cierra sus sesiones y le impide entrar; sus movimientos pasados se conservan con su nombre.
- La cuenta siempre conserva al menos una persona activa: no se puede desactivar a la última.
- La invitación manda un correo con enlace para crear contraseña (el mismo flujo de siempre) y se puede reenviar mientras no la use.

## Cambios por archivo

### API (`apps/api`)
- Migración `add_is_active_to_supplier_user`: `is_active` booleano, por defecto verdadero.
- `Supplier`: `users()` con el pivote y nueva relación `activeUsers()`; `User::supplierMembershipActive()`.
- Avisos a "todas las personas activas": `InviteSupplier`, `AwardRfq`, `CreateRfq`, `IssueOrder`, `RespondConnectionRequest` y `ManageCompanySupplier` pasan a `activeUsers`.
- `ResolveSupplier` y el login: una persona desactivada recibe 403 con un mensaje claro.
- `Domain/Suppliers/Actions/InviteSupplierMember.php` y `ManageSupplierMember.php` (nuevos): invitar, reenviar, activar y desactivar con la regla de la última activa.
- `Domain/Suppliers/Notifications/SupplierMemberInvited.php` (nuevo): correo de invitación del compañero.
- `SupplierTeamController` y rutas `GET/POST /supplier/team`, `PATCH /supplier/team/{user}`, `POST /supplier/team/{user}/resend`.
- `SupplierRfqController`: la cotización indica quién la envió (CA-2).
- Pruebas Feature: una por criterio y aislamiento entre proveedores.

### Suppliers (`apps/web/projects/suppliers`)
- Menú Cuenta: "Equipo" (`/equipo`).
- `features/team/team-page.ts` (nuevo): lista, estado (Activo, Invitación pendiente, Desactivado), "Tú", invitar en modal, activar o desactivar y reenviar.
- `features/team/team.ts` (nuevo): texto de estado y reglas de acciones, con pruebas.

### Documentación
- `docs/04-ux-ui.md` y `specs/README.md`.

## Orden
API (T1–T3), Suppliers (T4–T5), revisión visual (T6).
