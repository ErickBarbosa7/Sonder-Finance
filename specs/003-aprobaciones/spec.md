# 003 · Aprobaciones

**Estado:** Borrador · **Apps:** Business (decidir), Mobile (ver resultado) · **Depende de:** 002

## Historias de usuario
- Como aprobador, quiero ver solicitudes pendientes y aprobar, rechazar o pedir cambios.
- Como empleado, quiero saber el resultado y el motivo.

## Criterios de aceptación
**CA-1** Dado solicitud `pending`, Cuando el aprobador aprueba, Entonces pasa a `approved`, se registra en historial y se notifica al solicitante.
**CA-2** Dado rechazo o solicitud de cambios, Entonces el comentario es obligatorio.
**CA-3** Dado el solicitante es el mismo aprobador, Entonces no ve los botones y la API responde 403.
**CA-4** Dado `changes_requested`, Cuando el empleado edita y reenvía, Entonces vuelve a `pending`.
**CA-5** Dado solicitud no `pending`, Cuando se intenta aprobar, Entonces API responde 409.
**CA-6** Dado el dashboard, Entonces "Requiere tu atención" muestra el conteo de pendientes.

## UX
Barra de acciones fija en el detalle: [Rechazar] [Pedir cambios] [Aprobar]. Modal con textarea para motivo.

## Fuera de alcance
Aprobación multinivel por monto.
