# 056 · Envío de solicitud en la app móvil sin saltos

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** Mobile · **Depende de:** 027, 038

## Objetivo
Al terminar de enviar una solicitud desde la app, la navegación debe ser predecible y las pantallas deben mostrar datos al día, en todos los caminos posibles.

## Problema
- Inicio usa `allMyRequestsProvider`, que no se invalidaba al crear o cancelar una solicitud; al volver, Inicio mostraba cifras y lista viejas.
- Un filtro activo en Solicitudes (ej. "Rechazadas") escondía la solicitud recién creada.
- Mientras se enviaba, se podía salir de la pantalla: la solicitud se creaba sin ningún aviso.
- Un segundo toque o un Enter durante el envío podía disparar otro envío antes de que el botón se deshabilitara.

## Criterios de aceptación
**CA-1** Dado que se envía una solicitud, cuando termina, entonces se muestra una sola confirmación y después el detalle de esa solicitud, una sola vez.
**CA-2** Dado el detalle abierto tras enviar, cuando se vuelve atrás, entonces se regresa a la pantalla de origen (Inicio o Solicitudes) y no al formulario.
**CA-3** Dado que se envía una solicitud, cuando se vuelve a Inicio o a Solicitudes, entonces la solicitud nueva ya aparece sin refrescar a mano.
**CA-4** Dado un filtro de estado activo en Solicitudes, cuando se crea una solicitud, entonces el filtro se limpia para que se vea.
**CA-5** Dado que se está enviando, cuando se pulsa atrás, entonces no se sale de la pantalla hasta que termine.
**CA-6** Dado que se está enviando, cuando se vuelve a pulsar "Enviar" o Enter, entonces no se crea una segunda solicitud.
**CA-7** Dado que se cancela una solicitud desde el detalle, cuando se vuelve a Inicio, entonces las cifras están al día.
**CA-8** Dado el diálogo de confirmación, cuando se cierra con "Entendido", tocando fuera o con atrás del sistema, entonces siempre se llega al detalle y nunca se crea una segunda solicitud.

## Reglas de negocio
- RN-1 Los textos salen de las pantallas existentes; no se agregan nuevos.
- RN-2 No cambia la API.
