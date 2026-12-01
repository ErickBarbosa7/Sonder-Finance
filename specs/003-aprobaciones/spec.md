# 003 · Aprobaciones (recortada)

**Estado:** Aprobada · **Apps:** Business (decidir), Mobile (ver resultado) · **Depende de:** 002

> Recorte: sin "pedir cambios" ni aprobación multinivel.

## Historias de usuario
- Como aprobador, quiero ver las solicitudes pendientes y aprobarlas o rechazarlas.
- Como empleado, quiero saber el resultado y el motivo.

## Criterios de aceptación
**CA-1** Dado una solicitud `pending`, Cuando un aprobador (o un admin/owner) la aprueba, Entonces pasa a `approved` y queda en el historial.
**CA-2** Dado un rechazo, Entonces el motivo es obligatorio y queda visible para el solicitante.
**CA-3** Dado que el aprobador es también el solicitante, Entonces la API responde 403 y la UI no muestra las acciones.
**CA-4** Dado una solicitud que no está `pending`, Cuando se intenta aprobar o rechazar, Entonces la API responde 409.
**CA-5** Dado el dashboard de Business, Entonces veo el conteo de pendientes y la lista "Requiere tu atención".
**CA-6** Dado la pantalla de aprobaciones, Entonces cada solicitud se muestra como tarjeta accionable (referencia A de `design/design.md`): solicitante, monto, espera, ítems y acciones.

## Fuera de alcance
Pedir cambios, multinivel por monto, notificaciones (spec 007).
