# 014 · Plan

- `ui/lib/help/help.ts`: `HELP_CONTENT` (token por app), `GLOSSARY`, `HelpStore` (localStorage por usuario), `SdHelp` (botón + panel `<dialog>`), `SdTerm` ("?" con tooltip).
- Contenido en `business/src/app/core/help-content.ts` y `suppliers/src/app/core/help-content.ts`, provisto en `app.config.ts`.
- `SdHelp` en el encabezado de cada pantalla principal; `SdTerm` junto a IVA, pago, vigencia y estimado.
- "Volver a ver las ayudas" en `SdUserMenu`.
- Seed: el hotel tiene flujo completo (cotización con 3 respuestas, pendiente, orden cerrada, rechazada) para ver Sonder fuera de construcción.
