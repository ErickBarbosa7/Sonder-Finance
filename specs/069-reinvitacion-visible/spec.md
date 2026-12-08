# 069 · La re-invitación se puede responder

**Estado:** Aprobada (Erick, 2026-12-07) · **Apps:** API · **Depende de:** 028, 067

## Objetivo
Si un proveedor pidió conexión a una empresa (028), luego la empresa lo quitó y lo volvió a invitar (067), el vínculo quedaba `invited` pero marcado como iniciado por el proveedor. Por eso no salía en Clientes → Invitaciones ni en "Enviadas", y el proveedor no podía aceptarla ni rechazarla desde el aviso.

## Criterios de aceptación
**CA-1** Dado un proveedor que primero pidió conexión y después fue quitado, Cuando la empresa lo invita de nuevo, Entonces el vínculo queda `invited` e iniciado por la empresa, aparece en Clientes → Invitaciones y el proveedor puede aceptar o rechazar.
**CA-2** Dado vínculos ya guardados en `invited` marcados como iniciados por el proveedor, Cuando se despliega, Entonces una migración los marca como iniciados por la empresa.

## Fuera de alcance
- Botones de aceptar o rechazar dentro del panel de notificaciones (el aviso lleva a Invitaciones).
