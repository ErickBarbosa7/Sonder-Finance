# 001 · Plan técnico

## API
- Migraciones: `users.type` y `users.phone`; tablas `companies`, `departments`, `company_user` (department_id, is_active).
- Roles con spatie/laravel-permission en modo teams (`company_id`). Los roles son globales y se asignan por empresa.
- Tenancy:
  - `CurrentCompany` (scoped) guarda la empresa activa de la petición.
  - El middleware `ResolveCompany` la toma del header `X-Company-Id`. Si el usuario solo pertenece a una empresa, el header es opcional.
  - El trait `BelongsToCompany` aplica el global scope por `company_id`.
  - `ResolveCompany` se registra en la lista de prioridad **antes** de `SubstituteBindings`. Así el model binding ya ve el scope. Sin esto, se filtran datos de otras empresas.
- Endpoints:
  - `auth/login` (con `client`: business | suppliers | mobile), `auth/me`, `auth/logout`, `auth/forgot-password`, `auth/reset-password`.
  - `company` (GET/PUT), `departments` (CRUD), `users` (GET, POST para invitar, PATCH).
- Rate limit `login`: 5 intentos por minuto por email + IP, con mensaje en español.
- Invitación:
  - Se crea el usuario con una contraseña aleatoria y un token del broker de contraseñas.
  - Se envía el correo `InvitedToCompany` con un enlace a `/restablecer` en Business.
- Las pruebas usan PostgreSQL (`sonder_test`), el mismo motor que producción.

## Web (Business y Suppliers)
- En la librería `ui`:
  - `AuthStore` (signals + localStorage).
  - Interceptor: token, `X-Company-Id` y manejo de 401.
  - Guards `authGuard` y `guestGuard`.
  - Páginas de login, olvidé mi contraseña y restablecer, reutilizadas por ambas apps (`client` por DI).
- Business: tarjeta de usuario en el shell, selector de empresa si hay más de una, páginas Usuarios y Departamentos.

## Mobile
- `AuthRepository` (dio) y token en `flutter_secure_storage`.
- `authControllerProvider`; el `redirect` de go_router depende de la sesión.
- Pantallas: Login, Recuperar acceso e Inicio con shell de 4 pestañas.

## Pruebas (CA → test)
| CA | Test |
|----|------|
| CA-1 | `Auth/LoginTest`: logs in and returns token… |
| CA-2 | `Auth/LoginTest`: throttles after 5 failed attempts |
| CA-3 | `Auth/LoginTest`: blocks supplier accounts… |
| CA-4 | `Companies/UsersTest`: invites a user… |
| CA-5 | `Companies/TenancyTest` (5 casos) |
| CA-6 | `Auth/PasswordResetTest` |
