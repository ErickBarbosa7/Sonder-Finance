# 073 · Siguiente paso al aprobar una solicitud

**Estado:** Aprobada · **Apps:** business · **Depende de:** 003 (aprobaciones), 005 (cotizaciones)

## Objetivo
Al aprobar una solicitud, hoy solo aparece "SOL-xxx aprobada. Ya puede pasar a cotización." y el comprador tiene que buscarla. Se ofrece el siguiente paso sin sacar al aprobador de su fila de pendientes.

## Criterios de aceptación
**CA-1** Dado que apruebo desde Aprobaciones o Inicio y tengo rol comprador o administrador, cuando se aprueba, entonces el aviso trae el botón "Pedir cotizaciones", que abre la solicitud con "Solicitar cotizaciones" abierto.

**CA-2** Dado que apruebo desde el detalle de la solicitud, cuando se aprueba, entonces me quedo en la página y ya veo "Solicitar cotizaciones" y "Compra directa"; el aviso no trae botón.

**CA-3** Dado que no tengo rol comprador ni administrador, cuando apruebo, entonces el aviso no trae botón.

**CA-4** Dado que en Aprobaciones apruebo la última solicitud pendiente y puedo comprar, cuando se aprueba, entonces voy directo a esa solicitud con "Solicitar cotizaciones" abierto.

**CA-5** Un aviso con botón dura más que uno normal y se puede usar con teclado.

## Reglas de negocio
- RN-1: La duración de avisos con acción es una constante con nombre (`TOAST_MS.action`).

## Fuera de alcance
- Cambios en el API.
