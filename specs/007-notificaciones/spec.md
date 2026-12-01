# 007 · Notificaciones

**Estado:** Borrador · **Apps:** todas · **Depende de:** 002–006

## Criterios de aceptación
**CA-1** Dado un evento de la tabla, Entonces se crea notificación in-app para los destinatarios.
**CA-2** Dado la campana / pestaña de notificaciones, Entonces veo no leídas primero, contador, y al tocar navego al recurso y se marca leída.
**CA-3** Dado "Marcar todas como leídas", Entonces contador en 0.
**CA-4** (Opcional) Dado Mobile con token FCM registrado, Entonces recibo push en eventos del empleado.

| Evento | Destinatario |
|-------|-------------|
| Solicitud enviada | Aprobadores del departamento / admins |
| Solicitud aprobada / rechazada / cambios | Solicitante |
| Invitación de empresa | Proveedor |
| RFQ recibida | Proveedor |
| Cotización recibida | Comprador |
| Cotización seleccionada / descartada | Proveedor |
| OC emitida | Proveedor |
| OC aceptada / entregada | Comprador |
| Compra completada | Solicitante |

## UX
Mobile y web: polling cada 60 s en MVP. Correo solo para invitaciones y recuperación de contraseña.
