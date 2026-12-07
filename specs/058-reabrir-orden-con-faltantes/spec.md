# 058 · Reabrir una orden indicando qué faltó

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** API, Business, Suppliers · **Depende de:** 006, 055

## Objetivo
Una orden se cierra cuando todo lo ordenado fue recibido. Al reabrirla, la cantidad pendiente seguía en 0: "Registrar recepción" no mostraba ningún artículo y fallaba con "Escribe al menos una cantidad recibida." La orden quedaba atascada. Reabrir debe dejar algo por recibir, y el proveedor debe ver lo mismo que el comprador.

## Criterios de aceptación
**CA-1** Dado "Reabrir orden", cuando se abre el modal, entonces pide el motivo y, por cada artículo, la cantidad que no llegó o llegó mal (de 0 a lo ya recibido), con un botón "Todo".
**CA-2** Dado una orden `closed` totalmente recibida, cuando se reabre sin indicar ninguna cantidad, entonces responde 422 con "Indica qué cantidad no llegó para poder reabrir la orden." y sigue cerrada.
**CA-3** Dado una reapertura con cantidades, entonces la orden vuelve a su estado anterior, esas cantidades quedan como pendientes (recibido baja, faltan sube) y la solicitud pasa de `completed` a `ordered`.
**CA-4** Dado una reapertura con cantidades, entonces se guarda una recepción de tipo `adjustment` con cantidades negativas y el motivo como nota; las recepciones anteriores no se tocan (RN-7 de 006).
**CA-5** Dado una orden reabierta con pendientes, cuando se registra la recepción, entonces el modal lista los artículos pendientes y la orden se vuelve a cerrar al completarse.
**CA-6** Dado una cantidad mayor a lo recibido de ese artículo, entonces 422 en `items.N.quantity`.
**CA-7** Dado una orden ya reabierta antes de esta spec (abierta, sin nada pendiente), entonces el botón dice "Corregir recepción", usa el mismo modal y deja pendientes las cantidades indicadas sin cambiar su estado.
**CA-8** Dado una orden abierta con pendientes, entonces no se puede reabrir ni corregir (409) y la pantalla muestra "Registrar recepción".
**CA-9** Dado "Registrar recepción" en una orden sin nada pendiente, entonces el botón no aparece.
**CA-10** Dado el panel del proveedor, entonces ve la corrección en "Lo que registró {empresa}" como "Corrección" con las cantidades en negativo, su recibido/faltante se actualiza y el aviso de reapertura incluye lo que faltó.
**CA-11** Dado un usuario sin rol admin/buyer o sin motivo, entonces 403 y 422 como en 006 · CA-9.

## Reglas de negocio
- RN-1 La cantidad a devolver de un artículo no puede exceder lo que tiene recibido.
- RN-2 Al terminar la reapertura debe quedar al menos un artículo con pendiente > 0; si ya lo había (orden cerrada con faltantes), no hace falta indicar cantidades.
- RN-3 La corrección es un registro nuevo; nunca borra ni edita recepciones.
- RN-4 Nada hardcodeado: el tipo `adjustment` vive en `ReceiptStatus`.
- RN-5 Aplica 006 · RN-7 (sin límite de reaperturas, motivo de 3 a 300 caracteres).
