# 005 · RFQ y cotizaciones

**Estado:** Hecha · **Apps:** Business, Suppliers · **Depende de:** 003, 004

## Historias de usuario
- Como comprador, quiero crear una RFQ desde una solicitud aprobada e invitar proveedores.
- Como proveedor, quiero ver la RFQ y enviar precios, tiempo de entrega y condiciones.
- Como comprador, quiero comparar cotizaciones lado a lado y elegir una.

## Criterios de aceptación
**CA-1** Dado solicitud `approved`, Cuando creo RFQ con fecha límite y ≥ 1 proveedor activo, Entonces se crea `RFQ-#####`, la solicitud pasa a `in_sourcing` y proveedores son notificados.
**CA-2** Dado proveedor invitado, Cuando abre la RFQ, Entonces ve ítems y cantidades (no ve datos de otros proveedores) y su estado pasa a `viewed`.
**CA-3** Dado envío cotización con precio unitario por ítem, IVA, días de entrega, condiciones de pago y vigencia, Entonces se calculan subtotal/IVA/total y queda `submitted`.
**CA-4** Dado fecha límite vencida, Entonces el proveedor no puede enviar (API 409, UI deshabilitada con mensaje).
**CA-5** Dado proveedor no invitado, Cuando accede a la RFQ, Entonces 404.
**CA-6** Dado la comparación, Entonces veo tabla proveedores × ítems con totales, entrega y pago; se marcan "Mejor precio" y "Entrega más rápida"; nada se selecciona automáticamente.
**CA-7** Dado selecciono una cotización, Entonces queda `selected`, las demás `discarded`, RFQ `awarded`, y se notifica a todos los proveedores.
**CA-8** Dado proveedor rechaza participar, Entonces su estado es `declined`.

**CA-9** Dado un proveedor sin vínculo activo con la empresa, Cuando se intenta invitarlo a una RFQ, Entonces la API responde 422 (CA-7 de la spec 004).
**CA-10** Dado que cancelo una RFQ abierta, Entonces la solicitud regresa a `approved`.

## Reglas de negocio
- RN-1 IVA por defecto 16%, editable (0, 8 o 16).
- RN-2 Una cotización enviada no se edita.
- RN-3 Solo admin o buyer crean RFQ y adjudican.
- RN-4 La cotización debe incluir precio para todos los artículos de la solicitud.
- RN-5 Cada proveedor tiene una sola cotización por RFQ; puede corregirla (misma cotización, no una nueva) hasta la fecha límite (021 · CA-5).
- RN-6 En el comparador, "Mejor precio" = menor total; "Entrega más rápida" = menos días. Se muestra la diferencia de cada cotización contra el mejor total.

## UX
- Business: botón "Solicitar cotizaciones" en una solicitud aprobada; página Cotizaciones con la lista de RFQ; detalle de RFQ = comparador (tarjetas resumen por proveedor + matriz artículos × proveedores con el mejor precio por artículo resaltado); confirmación antes de adjudicar.
- Suppliers: bandeja de solicitudes de cotización con fecha límite resaltada; formulario por artículo con totales en vivo; confirmación antes de enviar.
