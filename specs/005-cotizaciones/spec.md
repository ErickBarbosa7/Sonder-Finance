# 005 · RFQ y cotizaciones

**Estado:** Borrador · **Apps:** Business, Suppliers · **Depende de:** 003, 004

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

## Reglas de negocio
- RN-1 IVA por defecto 16%, editable.
- RN-2 Cotización enviada no se edita.
