# 000 · Fundación del proyecto

**Estado:** En progreso · **Apps:** todas · **Depende de:** —

## Objetivo
Dejar las cuatro apps creadas, conectadas y con el sistema de diseño base, para que las specs siguientes solo agreguen funcionalidad.

## Criterios de aceptación
**CA-1** Dado el repo clonado, Cuando ejecuto `docker compose up -d` y los comandos del README, Entonces API, Business, Suppliers y Mobile arrancan en local.
**CA-2** Dado la API corriendo, Cuando consulto `GET /api/v1/health`, Entonces responde `200 {"status":"ok"}` y las tres apps muestran ese estado en una pantalla de prueba.
**CA-3** Dado cualquier app, Cuando la abro, Entonces usa Inter y los tokens de color de `docs/04-ux-ui.md`.
**CA-4** Dado la librería `ui`, Entonces existen componentes base: button, input, badge de estado, card, table, modal, toast, empty-state, skeleton.
**CA-5** Dado Flutter, Entonces existe `SonderTheme` con los mismos tokens y widgets base equivalentes.
**CA-6** Dado un push, Entonces lint y pruebas corren sin errores.

## Fuera de alcance
CI/CD en la nube, despliegue.
