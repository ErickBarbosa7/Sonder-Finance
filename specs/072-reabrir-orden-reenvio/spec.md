# 072 · El proveedor puede reenviar lo que faltó en una orden reabierta

**Estado:** Aprobada (Erick, 2026-12-07) · **Apps:** API (se ve en Suppliers y Business) · **Depende de:** 006, 058

## Objetivo
Al reabrir una orden cerrada (006 · CA-8) o corregir la recepción de una orden entregada (058), la orden regresaba a "Entregada". En ese estado el proveedor no tiene ningún paso siguiente, así que recibía el aviso pero no podía marcar que volvió a enviar lo que faltó.

## Criterios de aceptación
**CA-1** Dado una orden cerrada que se reabre con faltantes y cuyo estado anterior era "Entregada", Entonces vuelve a "En proceso" y el proveedor ve de nuevo la acción "Entregada" en su orden.
**CA-2** Dado una orden abierta en "Entregada" y recibida por completo, Cuando se corrige la recepción con faltantes, Entonces pasa a "En proceso".
**CA-3** Dado el aviso de orden reabierta, Entonces además del motivo y lo que falta dice "Cuando lo envíes, márcala de nuevo como entregada."
**CA-4** Dado que el proveedor marca de nuevo "Entregada", Entonces la empresa registra la recepción del faltante y la orden se cierra como hoy (058 · CA-5).

## Reglas de negocio
- RN-1 Si el estado anterior era "Emitida" o "Aceptada", se conserva: el proveedor ya tiene su siguiente paso.

## Fuera de alcance
- Rechazar una orden emitida (spec 071).
