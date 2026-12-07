# 059 · La empresa recibe solo después de que el proveedor entrega

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** API, Business · **Depende de:** 006, 052, 058

## Objetivo
Hoy la empresa puede registrar una recepción en cualquier estado abierto (Emitida, Aceptada, En proceso), aunque el proveedor no haya hecho nada. El proveedor controla su parte: marca "Entregada" y entonces la empresa confirma lo que llegó. Sin ese paso no hay recepción.

## Criterios de aceptación
**CA-1** Dado una orden `issued`, `accepted` o `in_progress`, cuando la empresa intenta registrar una recepción, entonces la API responde 409 con "El proveedor aún no marca la orden como entregada." y no guarda nada.
**CA-2** Dado una orden `delivered`, cuando se registra la recepción, entonces funciona como antes (parcial deja la orden abierta, completa la cierra).
**CA-3** Dado el detalle de una orden en `issued`, `accepted` o `in_progress` con mercancía pendiente, entonces "Registrar recepción" aparece desactivado con "Esperando a que el proveedor marque la entrega." y no abre el modal.
**CA-4** Dado una orden `delivered` con pendientes, entonces "Registrar recepción" está activo.
**CA-5** Dado Recepciones, entonces solo lista órdenes `delivered` con mercancía pendiente; las que el proveedor aún no entrega no aparecen.
**CA-6** Dado una orden reabierta (spec 058) que se cerró desde `delivered`, entonces vuelve a `delivered` y se puede registrar de inmediato; si se cerró desde otro estado (órdenes anteriores a esta spec), vuelve a ese estado y espera la entrega del proveedor.
**CA-7** Dado "Corregir recepción" (spec 058), entonces sigue disponible sin importar el estado, porque solo mueve cantidades ya recibidas a pendiente.
**CA-8** Dado el proveedor que marca "Entregada", entonces la empresa recibe el aviso "Registra lo recibido para cerrar la orden" (ya existía) y la orden pasa a la lista de Recepciones.

## Reglas de negocio
- RN-1 Solo `delivered` permite registrar recepciones; la regla vive en `OrderStatus::canReceive()`.
- RN-2 Una recepción parcial deja la orden en `delivered` hasta completar o hasta que se reabra.
- RN-3 Lo que el proveedor no ha entregado se maneja con él (nota de entrega, mensaje); la empresa no lo registra por él.
- RN-4 Nada hardcodeado: el mensaje y la regla salen de una sola definición.
