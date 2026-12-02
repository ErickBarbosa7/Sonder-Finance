# Plan · 029 Acceso único en el modal de la landing

## Estado actual
- Landing: `login-modal.ts` (solo entrar), páginas `login.ts` y `signup.ts` (2 pasos de empresa), `auth-aside.ts`.
- Business y Suppliers: `sd-login-page`, `sd-forgot-page`, `sd-reset-page` sobre `sd-auth-layout`; Suppliers además tiene `register-page.ts`.
- `goToLanding` (ui/handoff) ya manda a `/iniciar-sesion?app=…&volver=…`; `handoffUrl` ya arma `/entrar#token=…`.
- Los correos apuntan a `{app}/restablecer?token=…`; no se tocan: la app redirige.

## Cambios por archivo

### Landing (`apps/web/projects/landing`)
- `access/access-modal.ts` (nuevo): `<dialog>` con vista (`entrar | crear | recuperar | restablecer`), tipo de cuenta, pestañas y cierre; reemplaza `login-modal.ts`.
- `access/access-state.ts` (nuevo): tipos, textos y reglas puras (qué título, qué pasos, `volver` seguro); con pruebas.
- `access/login-form.ts`, `access/forgot-form.ts`, `access/reset-form.ts` (nuevos): formularios por paso.
- `access/company-signup-form.ts` (nuevo): lo de `signup.ts` extraído sin cambiar reglas ni pasos.
- `access/supplier-signup-form.ts` (nuevo): cuenta, negocio y qué vendes, con `GET /supplier-categories` y `POST /supplier/register`.
- `app.config.ts`: `/iniciar-sesion`, `/crear-cuenta`, `/recuperar` y `/restablecer` cargan la landing con el modal abierto en esa vista.
- `home.ts`: los accesos abren el modal con los textos de CA-2 y CA-7.
- Eliminar `login.ts`, `signup.ts` y `auth-aside.ts` al terminar; conservar `handoffUrl` y `safeReturnPath` en `access-state.ts`.

### Business y Suppliers
- `app.routes.ts`: `/login`, `/recuperar`, `/restablecer` y `/registro` redirigen a la landing con sus parámetros (`goToLanding` ampliado a las vistas nuevas).
- Eliminar `auth-pages.ts`, `register-page.ts` y `company-fields` de registro si queda sin uso.

### UI (`apps/web/projects/ui`)
- `handoff.ts`: `goToLanding` acepta la vista (`entrar`, `restablecer`, `crear`).
- Retirar `sd-login-page`, `sd-forgot-page`, `sd-reset-page` y `sd-auth-layout` cuando nada los use; actualizar `auth-layout.spec.ts`.

### Documentación
- `specs/011-login`, `specs/019-registro-empresa`, `specs/025-rediseno-acceso-landing` y `specs/004-proveedores`: nota de que 029 los reemplaza en lo indicado.
- `docs/04-ux-ui.md` y `specs/README.md`.

## Orden
Estado y pruebas puras (T1), pasos de entrar y recuperar (T2–T3), crear cuenta de empresa y de proveedor (T4–T5), rutas y redirecciones (T6–T7), limpieza (T8), documentación y revisión visual (T9).

## Riesgos
- El formulario de proveedor es largo; se parte en 3 pasos para el modal.
- Un `dialog` con formularios largos exige foco atrapado y desplazamiento propio en móvil.
- Redirecciones: probar un correo viejo de restablecer o de invitación de punta a punta.
