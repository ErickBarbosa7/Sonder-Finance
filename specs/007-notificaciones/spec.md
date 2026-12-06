# 007 · Notificaciones

**Estado:** Hecha · **Apps:** Business, Suppliers (Mobile en una spec posterior) · **Depende de:** 002–006

## Criterios de aceptación
**CA-1** Dado un evento de la tabla, Entonces se crea notificación in-app para los destinatarios.
**CA-2** Dado la campana / pestaña de notificaciones, Entonces veo no leídas primero, contador, y al tocar navego al recurso y se marca leída.
**CA-3** Dado "Marcar todas como leídas", Entonces contador en 0.
**CA-4** Dado un usuario en varias empresas, Entonces en Business solo ve notificaciones de la empresa activa; en Suppliers solo las del portal de proveedor.

_Push FCM en Mobile: fuera de alcance de esta spec._

| Evento | Destinatario |
|-------|-------------|
| Solicitud enviada | Admins |
| Solicitud aprobada / rechazada | Solicitante |
| Invitación de empresa | Proveedor |
| RFQ recibida | Proveedor |
| Cotización recibida | Comprador |
| Cotización seleccionada / descartada | Proveedor |
| OC emitida | Proveedor |
| OC aceptada / entregada | Comprador |
| Compra completada | Solicitante |

## UX
Web: campana en la barra superior con contador; panel con no leídas primero; polling cada 60 s.

## Reglas de negocio
- RN-1 Los correos ya existentes (invitaciones, recuperación, RFQ, cotizaciones, OC, compra completada) se mantienen; todos los eventos de la tabla crean además notificación in-app.
- RN-2 Eventos nuevos (solicitud enviada, aprobada/rechazada, OC aceptada/entregada) solo in-app.
- RN-3 "Solicitud enviada" llega a todos los admin activos; nunca al solicitante (spec 009).
- RN-4 ~~Se muestran las 30 más recientes.~~ Reemplazada por la paginación de la spec 048 (la campana muestra las 8 más recientes y la página `/notificaciones` lista todas).
