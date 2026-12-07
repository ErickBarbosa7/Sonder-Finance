# 006 · Órdenes de compra y recepción

**Estado:** Hecha · **Apps:** Business, Suppliers (Mobile en una spec posterior) · **Depende de:** 005

## Historias de usuario
- Como comprador, quiero generar la orden de compra desde la cotización seleccionada y descargarla en PDF.
- Como comprador, quiero hacer compra directa desde una solicitud aprobada (sin RFQ).
- Como proveedor, quiero aceptar la orden y actualizar su estado de entrega.
- Como comprador, quiero registrar lo recibido, incluyendo faltantes.

## Criterios de aceptación
**CA-1** Dado cotización `selected`, Cuando genero OC, Entonces se crea `OC-#####` en `issued` con ítems y precios copiados, PDF generado y proveedor notificado; solicitud pasa a `ordered`.
**CA-2** Dado compra directa, Cuando capturo proveedor y precios, Entonces se crea OC sin cotización.
**CA-3** Dado proveedor con OC `issued`, Cuando acepta, Entonces `accepted`; luego puede marcar `in_progress` y `delivered`.
**CA-4** Dado registro recepción con cantidades menores a lo ordenado, Entonces recepción `partial` y OC sigue abierta.
**CA-5** Dado lo recibido acumulado = lo ordenado, Entonces OC pasa a `closed` y solicitud a `completed`; empleado notificado.
**CA-6** Dado cualquier cambio de estado, Entonces aparece en la línea de tiempo con usuario y fecha.
**CA-8** Dado una OC `closed`, Cuando un admin o comprador la reabre con un motivo, Entonces vuelve al estado que tenía antes de cerrarse, la solicitud pasa de `completed` a `ordered`, el motivo, usuario y fecha quedan en la línea de tiempo y el proveedor es notificado.
**CA-9** Dado una OC que no está `closed`, o un reabrir sin motivo, o un usuario sin rol admin/buyer, Entonces no se reabre (409, 422 y 403).
**CA-7** Dado el PDF, Entonces contiene datos de empresa, proveedor, folio, ítems, totales y condiciones.

## Reglas de negocio
- RN-1 Solo admin o buyer generan OC y registran recepciones.
- RN-2 La OC copia ítems y precios de la cotización y no se editan después.
- RN-3 El proveedor solo avanza `issued` → `accepted` → `in_progress` → `delivered`.
- RN-4 Una recepción no puede exceder la cantidad pendiente de cada ítem.
- RN-5 Una solicitud tiene como máximo una OC (cuenta también el borrador, spec 046).
- RN-7 Reabrir se permite siempre que la OC esté `closed`, sin límite de veces; el motivo es obligatorio (3 a 300 caracteres). No borra ni modifica recepciones ya registradas.
  Spec 058: al reabrir se indica qué cantidad no llegó; queda como pendiente mediante una recepción `adjustment`.
- RN-6 Compra directa solo con proveedores con vínculo activo; IVA 0, 8 o 16. Spec 046: se puede guardar como borrador sin proveedor ni folio y emitirla después.

## UX
- Business: botón "Generar orden de compra" en una RFQ adjudicada; "Compra directa" en una solicitud aprobada; página Órdenes con lista y detalle (ítems, recibido vs. ordenado, línea de tiempo, descargar PDF, registrar recepción, reabrir orden cerrada con motivo).
- Suppliers: bandeja de órdenes; detalle con botones para aceptar, iniciar y marcar entregada; descargar PDF.
