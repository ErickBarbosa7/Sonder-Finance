# 020 · Inicio del proveedor

**Estado:** Aprobada · **Apps:** Suppliers, API · **Depende de:** 004, 005, 006 · **Entregable:** 2 (Sonder Proveedores)

## Objetivo
Que el proveedor sepa al entrar qué le toca hacer hoy y cómo le va con sus clientes, igual de claro que el Inicio de Business.

## Historias de usuario
- Como proveedor, quiero ver qué solicitudes de cotización vencen pronto, para no perder ventas.
- Como proveedor, quiero saber cuántas cotizaciones gané, para medir cómo me va.

## Criterios de aceptación
**CA-1** Dado el Inicio, Entonces veo 4 indicadores: por cotizar, cierran en 48 h, órdenes por entregar y cotizaciones ganadas en los últimos 90 días (con % de éxito).
**CA-2** Hay una lista "Requiere tu atención" ordenada por urgencia: invitaciones de empresas sin responder, solicitudes por cotizar (la que cierra primero arriba), cotizaciones capturadas por un cliente para revisar (012) y órdenes nuevas por aceptar.
**CA-3** Hay "Primeros pasos" para un proveedor nuevo: completar perfil, elegir categorías, aceptar su primera invitación y enviar su primera cotización; se marcan solos y se pueden ocultar.
**CA-4** Los datos solo incluyen lo del proveedor en sesión (nunca de otros proveedores) — prueba de aislamiento.

## Fuera de alcance
- Reportes avanzados y gráficas históricas (fuera del MVP).
