# 062 · El contador de Solicitudes de proveedores sigue a los avisos

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** Business · **Depende de:** 028, 039

## Objetivo
En Proveedores, la pestaña "Solicitudes" mostraba (0) aunque había una solicitud de un proveedor esperando respuesta. La página solo recargaba "Mis proveedores" y el directorio con los avisos nuevos (`supplier_*`); la solicitud llega como `connection_requested`, y el contador no se actualizaba hasta recargar la página. Tampoco se actualizaba al aceptar o rechazar una.

## Criterios de aceptación
**CA-1** Dado Proveedores abierto, cuando llega un aviso `connection_requested`, entonces el contador de Solicitudes sube sin recargar la página.
**CA-2** Dado el mismo aviso con la lista de Solicitudes visible, entonces la lista también se actualiza.
**CA-3** Dado que se acepta o rechaza una solicitud, entonces el contador baja y "Mis proveedores" se actualiza.
**CA-4** Dado un aviso `connection_accepted` o `connection_rejected`, entonces los contadores también se actualizan.
**CA-5** Dado un aviso que no es de proveedores (por ejemplo `order_issued`), entonces no se hace ninguna recarga de más.

## Reglas de negocio
- RN-1 Se escuchan los prefijos `supplier_` y `connection_`; no hay peticiones extra (spec 039).
- RN-2 No cambia el API.
