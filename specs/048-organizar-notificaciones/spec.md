# 048 · Organizar notificaciones

**Estado:** Hecha (aprobada 2026-12-06) · **Apps:** API, ui, Business, Suppliers · **Depende de:** 007, 039

## Objetivo
Con mucho uso, la campana (007) mezcla todo en una lista de 30 y las viejas se pierden. Las que piden una acción deben distinguirse de las informativas, haber una página para ver todas y limpiarse solas.

## Historias de usuario
- Como usuario, quiero que el contador cuente solo lo que requiere mi acción, para no ignorarlo por exceso de avisos.
- Como usuario, quiero ver todas mis notificaciones con filtros, para encontrar una vieja.
- Como usuario, quiero que se marquen leídas al abrir el recurso, para no limpiarlas a mano.

## Criterios de aceptación
**CA-1** Dado cada tipo de notificación, Entonces pertenece a un grupo: `action` (requiere acción) o `info`, definido en un enum del backend y enviado por la API en el campo `group`.
**CA-2** Dado la campana, Entonces el contador rojo cuenta solo las `action` sin leer; las `info` sin leer se ven con un punto discreto y no suman al contador.
**CA-3** Dado el panel de la campana, Entonces muestra las 8 más recientes con pestañas "Pendientes" (action sin leer) y "Todas", y el enlace "Ver todas".
**CA-4** Dado `/notificaciones` (Business y Suppliers), Entonces lista todas con paginación, filtro por grupo (Todas, Requieren acción, Informativas) y por estado (Todas, Sin leer, Leídas), y "Marcar todas como leídas".
**CA-5** Dado que abro el recurso de una notificación (solicitud, RFQ, orden), Cuando carga su pantalla, Entonces las notificaciones de ese recurso se marcan leídas y el contador baja.
**CA-6** Dado una notificación leída con más de N días, Entonces un job diario la elimina; N viene de configuración. Las sin leer nunca se purgan.
**CA-7** Dado un usuario en varias empresas, Entonces Business sigue mostrando solo las de la empresa activa y Suppliers solo las del portal (007 · CA-4).
**CA-8** Dado sin notificaciones o sin resultados del filtro, Entonces estado vacío con texto claro.
**CA-9** Dado el polling (039), Entonces el ETag y el 304 siguen funcionando.

## Reglas de negocio
- RN-1 Grupos: `action` = solicitud enviada, cotización recibida, conexión solicitada, orden emitida, RFQ recibida. El resto es `info`. La asignación vive en un solo lugar (enum) y se puede cambiar sin tocar el front.
- RN-2 Se reemplaza el tope fijo de 30 (007 · RN-4) por paginación; la campana pide solo 8.
- RN-3 CA-5 usa `path` de la notificación como llave del recurso; no se agrega tabla nueva.
- RN-4 Toda consulta filtra por usuario y `company_id` en el backend.
- RN-5 Nada hardcodeado: grupos en enum, días de retención y tamaño de página en config.

## UX
- Campana: pestañas, contador solo de acción, enlace "Ver todas".
- Página `/notificaciones`: filtros tipo chips, lista con fecha relativa, paginación, acción "Marcar todas como leídas".
- Textos en español (México).

## Fuera de alcance
- Agrupar repetidas ("5 cotizaciones nuevas").
- Preferencias por usuario (silenciar informativas, canal correo).
- Push móvil (FCM).

## Preguntas abiertas
- ¿Retención de 90 días para leídas? Recomendado.
