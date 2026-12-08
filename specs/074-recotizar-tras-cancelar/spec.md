# 074 · Volver a pedir cotizaciones tras cancelar

**Estado:** Aprobada · **Apps:** business · **Depende de:** 005 (cotizaciones), 068 (selector de proveedores)

## Objetivo
Al cancelar una solicitud de cotización, la solicitud de compra regresa a *Aprobada*, pero la pantalla de la cotización cancelada no ofrece salida. Se agrega un camino claro para volver a cotizar o comprar directo, sin reabrir la cancelada (a los proveedores ya se les avisó).

## Criterios de aceptación
**CA-1** Dado una solicitud de cotización cancelada, cuando la abro, entonces veo "Cancelaste esta solicitud de cotización. La solicitud SOL-xxx sigue aprobada."

**CA-2** Dado que la solicitud sigue aprobada, sin otra cotización abierta ni orden, y soy comprador o administrador, cuando veo el aviso, entonces tengo "Volver a pedir cotizaciones" y "Compra directa".

**CA-3** Dado que pulso "Volver a pedir cotizaciones", cuando se abre el modal, entonces vienen marcados los mismos proveedores (los que sigan activos) y las mismas indicaciones; la fecha límite es nueva.

**CA-4** Dado que pulso "Compra directa", cuando confirmo, entonces voy a la solicitud con la compra directa abierta.

**CA-5** Dado que la solicitud ya tiene otra cotización u orden, cuando abro la cancelada, entonces en lugar de botones veo un enlace a la solicitud.

## Reglas de negocio
- RN-1: La cotización cancelada no se reabre; se crea una nueva con folio propio.

## Fuera de alcance
- Cambios en el API.
