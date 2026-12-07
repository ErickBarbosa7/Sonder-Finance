# 060 · Solicitud de cotización abierta sin cotización propia

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** Suppliers · **Depende de:** 012, 021

## Objetivo
Al abrir una solicitud de cotización desde una notificación o desde la lista, cuando el proveedor no envió cotización y ya no puede cotizar (la declinó, se canceló o cerró), la tabla mostraba "$0.00" en precios, importes, subtotal, IVA y total. Parecía una cotización en cero. Debe decir claramente que no hay cotización.

## Criterios de aceptación
**CA-1** Dado una solicitud sin cotización propia que ya no se puede cotizar, entonces precio unitario e importe muestran "—", no "$0.00".
**CA-2** Dado el mismo caso, entonces no aparecen Subtotal, IVA ni Total; en su lugar se lee el motivo.
**CA-3** Dado que declinó, el motivo es "Declinaste cotizar esta solicitud. {empresa} ya fue avisada."
**CA-4** Dado que la empresa la canceló, el motivo es "{empresa} canceló esta solicitud. Ya no necesitas cotizar."
**CA-5** Dado que cerró sin que enviara cotización, el motivo es "Esta solicitud cerró sin que enviaras una cotización."
**CA-6** Dado una solicitud por cotizar, o con cotización enviada, entonces todo se ve como antes (formulario editable o precios reales y totales).

## Reglas de negocio
- RN-1 Los textos salen de `noQuoteMessage()`; una sola definición.
- RN-2 No cambia el API.
