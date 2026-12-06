# 047 · Plan técnico

## API
- Migración: `users.must_change_password` boolean, default false.
- Action `Domain/Companies/Actions/ManageCompanyMember`: `assignPassword(Company, User $by, User $member, ?string $password)` (genera si es nulo, hash, `email_verified_at`, `must_change_password = true`, borra tokens y tokens de reset, registra quién y cuándo), `resend`, `changeEmail`. Aborta 409 si `email_verified_at` no es nulo.
- Endpoints en `CompanyUserController` (solo admin): `POST /users/{user}/password`, `POST /users/{user}/resend` (`throttle:10,1` + 1/min por persona), `PATCH /users/{user}/email`.
- `CompanyUserResource`: agrega `pending` (`email_verified_at` nulo).
- Auth: `LoginResponse` / `MeResource` incluye `must_change_password`; `POST /auth/change-password` (autenticado; valida política de 031, apaga la bandera, cierra otras sesiones).
- Registro de auditoría: columna o tabla existente de actividad; sin guardar la contraseña.

## Business / Landing
- Business `features/settings` (Usuarios): etiqueta "Invitación pendiente", botón "Asignar contraseña", menú ⋯ con "Reenviar invitación" y "Corregir correo"; modal con contraseña generada y "Copiar".
- Pantalla "Crea tu contraseña" y guard funcional que redirige mientras `must_change_password` sea true (Business y Landing).

## Pruebas
`tests/Feature/Companies/MemberAccessTest.php`: CA-1 a CA-10, RN-2, RN-6, aislamiento por empresa. Web: spec del modal y del guard.
