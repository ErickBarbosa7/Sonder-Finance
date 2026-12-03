# 038 · El solicitante entra a la app móvil

**Estado:** Aprobada (2026-12-02) · **Apps:** landing, business · **Depende de:** 009, 018, 036, 037

## Objetivo
Quien solo tiene rol `requester` pide desde la app móvil (spec 009), pero la landing lo manda a Business al iniciar sesión o al crear su contraseña desde la invitación. Debe ir a la app (`app-sonder.netlify.app`).

## Criterios de aceptación
**CA-1** Dado una cuenta de empresa cuyos roles son solo `requester`, Cuando inicia sesión en la landing, Entonces va a la app móvil (no a Business).
**CA-2** Dado esa misma cuenta, Cuando crea su contraseña desde el correo de invitación, Entonces al terminar va a la app móvil.
**CA-3** Dado una cuenta con otro rol además de `requester` (ej. `buyer`), Entonces entra a Business como hoy.
**CA-4** Dado una cuenta solo `requester` con sesión en Business (enlace guardado), Cuando abre cualquier pantalla, Entonces Business la manda a la app móvil.

## Reglas
- RN-1 La app móvil tiene su propio inicio de sesión: la sesión de la web no viaja a la app.
- RN-2 La URL de la app vive en `environment.mobileUrl` de landing y business.

## Fuera de alcance
- Pasar la sesión de la web a la app.
- Cambios en la API o en el correo de invitación.
