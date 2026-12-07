# 055 · Recepciones: pendientes y recibidas

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** Business · **Depende de:** 006, 052

## Objetivo
Al registrar la última recepción de una orden, la orden se cierra y desaparece de Recepciones (052 · CA-6), sin ninguna señal de que se recibió. Recepciones debe mostrar también lo ya recibido, y el cierre debe llevar ahí.

## Historias de usuario
- Como comprador, quiero ver en Recepciones las órdenes ya recibidas, para confirmar qué llegó.
- Como comprador, quiero que al cerrar una orden me lleve a lo recibido, para ver que quedó registrada.

## Criterios de aceptación
**CA-1** Dado Recepciones, Entonces hay dos vistas: "Pendientes" (por defecto, igual que 052) y "Recibidas".
**CA-2** Dado la vista "Recibidas", Entonces lista las órdenes cerradas de mi empresa, las más recientes primero, paginadas de 20 en 20.
**CA-3** Dado una orden con recepción parcial, Cuando registro la recepción, Entonces me quedo en la orden y sigue en "Pendientes" (sin cambio).
**CA-4** Dado que registro la última recepción y la orden pasa a `closed`, Entonces aparece "Todo recibido. {folio} cerrada." y voy a Recepciones › Recibidas, donde la veo.
**CA-5** Dado la vista elegida, Entonces queda en la URL (`?vista=recibidas`) para poder recargar o compartir.
**CA-6** Dado la vista "Recibidas" sin órdenes, Entonces el estado vacío dice "Aún no hay órdenes recibidas".

## Reglas de negocio
- RN-1 No cambia la API: "Recibidas" usa el filtro de estado `closed` que ya existe; "Pendientes" sigue con `pending_receipt=1`.
- RN-2 La lista general de Órdenes no cambia.
- RN-3 Textos y estados salen de las mismas fuentes que 006 y 052; nada hardcodeado.

## Fuera de alcance
- Fecha de la última recepción o detalle por recepción en la lista (se ve al abrir la orden).
- Cambios en la API.
