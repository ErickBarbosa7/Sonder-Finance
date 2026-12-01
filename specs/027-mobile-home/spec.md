# 027 · Mobile — Home dashboard del solicitante

**Estado:** Aprobada · **App:** Mobile (Flutter) · **Depende de:** 002, 001

## Objetivo

Reemplazar el empty state del `HomeScreen` por un dashboard útil que muestre
el estado actual de las solicitudes del usuario y permita actuar en un toque.

## Historias de usuario

- Como solicitante, quiero ver cuántas solicitudes tengo pendientes de
  aprobación al abrir la app, para saber si algo está atascado.
- Como solicitante, quiero ver mis solicitudes más recientes sin cambiar de
  pestaña, para hacer seguimiento sin navegar.
- Como solicitante, quiero crear una solicitud desde el home en un toque.

## Criterios de aceptación

**CA-1** Dado el home autenticado con solicitudes, Entonces muestra tres
contadores: Pendientes (pending+reviewing), Aprobadas, Rechazadas. Cada
contador es tappable y navega a `/solicitudes` con el filtro activo.

**CA-2** Dado el home, Entonces muestra las últimas 5 solicitudes como lista
compacta con folio, título, estado y fecha. Cada fila navega a su detalle.

**CA-3** Dado el home sin solicitudes, Entonces muestra el empty state actual
("¿Necesitas algo?") con el botón de nueva solicitud.

**CA-4** Dado el home con solicitudes, Entonces el FAB "Nueva solicitud" sigue
visible. El AppBar muestra el logo y el saludo queda en la sección superior de
la lista.

**CA-5** Dado cualquier estado, Entonces pull-to-refresh recarga los datos.

**CA-6** Dado el home, Entonces los contadores e items se obtienen del
endpoint `GET /purchase-requests?mine=1` ya implementado en
`requests_repository.dart`. No se añade endpoint nuevo.

**CA-7** Dado el home en carga inicial, Entonces muestra shimmer o skeletons
en lugar de un indicador de progreso centrado.

## Reglas de negocio

- Solo solicitudes del usuario autenticado (`mine=1`).
- Contadores calculados en cliente desde la lista completa; no se agrega
  endpoint de resumen.
- El filtro activo al tocar un contador se pasa como query param a
  `RequestsScreen` vía `GoRouter`.

## UX

- Colores de estado: `warning500` (pendiente), `success600` (aprobada),
  `danger600` (rechazada) — alineados con `SonderColors`.
- Los contadores van en una fila de 3 `Card` con número grande y etiqueta.
- La lista reciente usa `ListTile` compacto con `RequestCard` adaptado o un
  tile propio con altura 64 px.
- Shimmer: `Container` con `ColorFiltered` o paquete `shimmer` si ya está
  en `pubspec.yaml`; si no, skeleton gris estático.

## Fuera de alcance

- Notificaciones push (spec 007).
- Widget nativo de home screen iOS/Android.
- Contadores de otras personas del equipo.
- Cambiar el diseño de `RequestsScreen`, `NewRequestScreen` ni
  `RequestDetailScreen`.

## Preguntas abiertas

- Ninguna.
