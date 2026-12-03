# 039 · Vistas que se actualizan solas

**Estado:** Aprobada (2026-12-02) · **Apps:** api, business, suppliers · **Depende de:** 007

## Objetivo
Que las pantallas de trabajo se actualicen sin recargar cuando pasa algo relevante (solicitud nueva, cotización recibida, orden aceptada…), sin peticiones extra y sin servicios nuevos (plan gratuito de Render).

## Decisión técnica
- Se reutiliza el polling de la campana (`/notifications`, spec 007): ya trae el tipo (`kind`) de cada aviso.
- Cuando la campana ve un aviso que no conocía, publica su `kind`. Cada pantalla escucha solo los `kind` que le importan y recarga sus datos. Si nada cambió, no hay ninguna petición extra.
- Intervalo de la campana: 30 s (antes 60 s), solo con la pestaña visible. Al volver a la pestaña se consulta en el momento.
- `/notifications` responde con `ETag`. Si nada cambió, la API contesta `304` sin cuerpo después de una sola consulta de conteo (sin leer la lista). El navegador reenvía el `ETag` solo, sin código extra.
- La API sigue filtrando por `company_id` y por rol.
- Sin WebSockets: se descartó Pusher para no sumar cuentas ni piezas externas.

## Qué pantalla escucha qué aviso
| App | Pantalla | Avisos (`kind`) |
|-----|----------|-----------------|
| Business | Inicio | todos los de solicitudes, cotizaciones y órdenes |
| Business | Solicitudes (lista y detalle) | `request_*` |
| Business | Aprobaciones | `request_*` |
| Business | Cotizaciones (lista y comparador) | `quotation_*`, `request_approved` |
| Business | Órdenes y Recepciones (lista y detalle) | `order_*` |
| Business | Proveedores | `supplier_*` |
| Suppliers | Inicio | `rfq_*`, `quotation_*`, `order_*` |
| Suppliers | Cotizaciones (lista y detalle) | `rfq_*`, `quotation_*` |
| Suppliers | Órdenes (lista y detalle) | `order_*` |

No se actualizan solas (solo cambian por acción del propio usuario): Mi empresa, Usuarios, Departamentos, Configuración, Equipo, Perfil.

## Criterios de aceptación
**CA-1** Dado un aviso nuevo, Cuando la campana lo recibe, Entonces publica su `kind` una sola vez (no se repite en consultas siguientes).
**CA-2** Dado una pantalla de la tabla abierta, Cuando llega un `kind` que escucha, Entonces recarga sus datos sin recargar la página y sin perder filtros.
**CA-3** Dado un `kind` que la pantalla no escucha, Entonces no hace ninguna petición.
**CA-4** Dado la carga inicial de la campana, Entonces no dispara recargas (los avisos viejos no cuentan como nuevos).
**CA-5** Dado la pestaña oculta, Entonces no se consulta; Cuando vuelve a ser visible, Entonces se consulta en ese momento.
**CA-6** El intervalo de la campana es 30 s.
**CA-7** Dado que no hay avisos nuevos ni leídos desde la consulta anterior, Cuando la campana vuelve a consultar con `If-None-Match`, Entonces la API responde `304` sin cuerpo.
**CA-8** Dado varios avisos nuevos en la misma consulta, Entonces cada pantalla recarga una sola vez.

## Costo estimado
Una persona con Business visible 8 h: ~960 consultas al día, casi todas `304` de pocos bytes. Las recargas de pantalla solo ocurren cuando hay un aviso nuevo para ella.

## Límite conocido
Solo se actualiza quien recibe el aviso (spec 007). Ej.: un comprador no recibe `request_submitted`, así que su lista de solicitudes no se actualiza sola con solicitudes nuevas pendientes (todavía no le tocan).

## Fuera de alcance
- WebSockets y app móvil.
