# 071 · El proveedor no puede surtir una orden

**Estado:** Aprobada · **Apps:** api, suppliers, business · **Depende de:** 005 (cotizaciones), 006 (órdenes)

## Objetivo
Hoy, si el proveedor elegido ya no puede surtir una orden (sin existencia, cambió el precio, no llega a la fecha), no hay salida: el proveedor solo puede avanzarla y la empresa no puede cancelarla. La orden y la solicitud quedan atoradas. Se da al proveedor una forma clara de rechazarla antes de aceptarla y a la empresa un camino para seguir comprando, aprovechando la comparación que ya hizo.

## Historias de usuario
- Como proveedor, quiero avisar que no puedo surtir una orden y por qué, para no dejar a la empresa esperando.
- Como comprador, quiero elegir la siguiente mejor cotización o volver a cotizar, para no empezar de cero.

## Criterios de aceptación
**CA-1** Dado una orden en estado *Emitida*, cuando el proveedor abre su detalle, entonces ve "No puedo surtir esta orden" junto a "Aceptar orden".

**CA-2** Dado que pulso "No puedo surtir esta orden", cuando confirmo, entonces debo elegir un motivo (Sin existencia, Cambió el precio, No llego a la fecha de entrega, Otro). Con "Otro" el texto es obligatorio. Sin motivo no se envía.

**CA-3** Dado que el proveedor rechaza, cuando se guarda, entonces la orden pasa a *Rechazada por el proveedor*, queda en su historial con el motivo y el proveedor ya no puede cambiarla.

**CA-4** Dado una orden *Aceptada*, *En proceso* o *Entregada*, cuando el proveedor la ve, entonces no tiene opción de rechazar. El API responde 409 si se intenta.

**CA-5** Dado que el proveedor rechazó, cuando ocurre, entonces quien creó la orden recibe un aviso con el proveedor, el folio y el motivo.

**CA-6** Dado una orden rechazada que vino de una solicitud de cotización, cuando la empresa abre el detalle, entonces ve el motivo y las acciones "Elegir otra cotización" y "Volver a cotizar". Si la orden fue compra directa, ve "Volver a cotizar" y "Nueva compra directa".

**CA-7** Dado que pulso "Elegir otra cotización", cuando se abre la comparación, entonces aparecen las demás cotizaciones de esa solicitud de cotización que siguen vigentes. La del proveedor que rechazó aparece marcada y no se puede elegir.

**CA-8** Dado que elijo otra cotización, cuando confirmo, entonces se emite una orden nueva para ese proveedor, que recibe el aviso de cotización elegida y la orden como cualquier ganador. La orden rechazada queda ligada a la nueva para trazabilidad.

**CA-9** Dado que pulso "Volver a cotizar", cuando confirmo, entonces se abre "Solicitar cotizaciones" para la misma solicitud, con el proveedor que rechazó desmarcado.

**CA-10** Dado que el proveedor rechazó, cuando la empresa todavía no decide, entonces la solicitud de compra vuelve a *En cotización*, para no aparecer como ya ordenada.

**CA-11** La empresa no tiene botón para cancelar órdenes emitidas (fuera de alcance por decisión de producto).

## Reglas de negocio
- RN-1: Solo se rechaza desde *Emitida*. Una vez aceptada, el proveedor se comprometió; cualquier cambio se arregla fuera de Sonder.
- RN-2: Los motivos son una enumeración con nombre (`OrderDeclineReason`), no textos sueltos.
- RN-3: Al elegir otra cotización, solo cuentan cotizaciones vigentes (fecha de vigencia no vencida).
- RN-4: Todo filtrado por `company_id` / proveedor en el backend, como el resto de órdenes.

## UX
- Proveedor: botón secundario "No puedo surtir esta orden" junto a "Aceptar orden"; modal con motivos como opciones de radio y campo de texto para "Otro".
- Empresa: aviso destacado en el detalle de la orden ("Proveedor X no puede surtir esta orden: Sin existencia") con las dos acciones; estado en listas con color de advertencia.
- Estado nuevo en etiquetas: "Rechazada por el proveedor".

## Fuera de alcance
- Que la empresa cancele órdenes.
- Que el proveedor pida cancelación después de aceptar.
- Rechazo parcial (solo algunos artículos).
- App móvil.
