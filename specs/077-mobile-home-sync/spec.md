# 077 · Mobile — Home sincronizado con el inicio web

**Estado:** Borrador · **Apps:** Mobile (Flutter) · **Depende de:** 027, 003, 005

Reemplaza los CA-1 y CA-6 y la regla "Contadores calculados en cliente" de
la spec 027. Lo demás de la 027 sigue vigente (CA-2 a CA-5 y CA-7).

## Objetivo

Hoy el home móvil muestra 3 contadores (Pendientes, Aprobadas, Rechazadas),
calculados en el teléfono. El inicio web de empresa muestra otros 4. Esta
spec hace que el móvil muestre los mismos 4 contadores con la misma fuente
(`GET /dashboard`), para que ambos paneles digan lo mismo.

Problemas que corrige:

- Los contadores salen de `GET /purchase-requests?mine=1&per_page=50`. Con
  más de 50 solicitudes, las cifras salen incompletas.
- "Aprobadas" junta `approved` e `in_sourcing`, así que no distingue lo que
  falta cotizar de lo que ya está en cotización (el centro del producto).
- El código busca `changes_requested` y la spec 027 menciona `reviewing`.
  Ninguno existe en `RequestStatus`.

## Historias de usuario

- Como solicitante, quiero ver en el móvil las mismas cifras que en la web,
  para no dudar de cuál es la correcta.
- Como solicitante, quiero saber cuántas de mis solicitudes ya están en
  cotización, para saber que compras ya está trabajando en ellas.

## Criterios de aceptación

**CA-1** Dado el home autenticado con solicitudes, Entonces muestra 4
contadores, en este orden y con estas etiquetas, iguales al inicio web
(`apps/web/projects/business/src/app/features/home/home.ts`):

| Etiqueta            | Campo de `GET /dashboard`        | Formato                  |
|---------------------|----------------------------------|--------------------------|
| Por aprobar         | `data.requests.pending`          | entero                   |
| Valor pendiente     | `data.requests.pending_amount`   | moneda MXN (`$0.00`)     |
| Listas para cotizar | `data.requests.approved`         | entero                   |
| En cotización       | `data.requests.in_sourcing`      | entero                   |

**CA-2** Dado el home, Entonces los contadores se obtienen solo de
`GET /api/v1/dashboard` (endpoint ya existente). No se calculan en cliente
y no se agrega endpoint nuevo.

**CA-3** Dado un usuario con más de 50 solicitudes, Entonces los contadores
coinciden con los del inicio web para ese mismo usuario.

**CA-4** Dado un tap en un contador de conteo, Entonces navega a
`/solicitudes` con el filtro activo:
- Por aprobar → `pending`
- Listas para cotizar → `approved`
- En cotización → `in_sourcing`

"Valor pendiente" navega con el filtro `pending`.

**CA-5** Dado `RequestsScreen`, Entonces sus chips de filtro incluyen
"En cotización" (`in_sourcing`), además de Todas, Pendientes, Aprobadas y
Rechazadas.

**CA-6** Dado el código móvil, Entonces no queda ninguna referencia a los
estados `changes_requested` ni `reviewing`.

**CA-7** Dado pull-to-refresh, Entonces recarga los contadores (`/dashboard`)
y la lista reciente.

**CA-8** Dado un error al cargar `/dashboard`, Entonces la sección de
contadores muestra un mensaje breve con opción "Reintentar". La lista
reciente se muestra igual si su carga tuvo éxito.

## Reglas de negocio

- RN-1 La visibilidad la decide el backend (`PurchaseRequest::scopeVisibleTo`):
  un solicitante sin rol admin/buyer solo ve lo suyo. Un admin o buyer
  ve las cifras de toda la empresa, igual que en la web.
- RN-2 `/dashboard` filtra por `company_id` en el backend. El móvil no
  filtra ni recalcula.
- RN-3 El home móvil ignora `attention` y `setup` de la respuesta (fuera de
  alcance).
- RN-4 La lista de "últimas 5" (027 · CA-2) se pide con
  `GET /purchase-requests?mine=1&per_page=5`, no con la lista completa.

## UX

- Grid de 2×2 `Card`, número grande y etiqueta debajo.
- Colores alineados con el web (`tone` de `sd-stat`) usando `SonderColors`:
  - Por aprobar: ámbar (`warning500`)
  - Valor pendiente: violeta (agregar el token a `SonderColors`; hoy no existe y no se hardcodea el color)
  - Listas para cotizar: verde (`success600`)
  - En cotización: azul (`primary600`)
- "Valor pendiente" usa `formatMoney` de `core/format/format.dart`.
- Carga: skeleton de 4 tarjetas (027 · CA-7).

## Implementación sugerida

- `features/home/data/dashboard_repository.dart`: `DashboardRepository.get()`
  contra `/dashboard`, modelo `DashboardSummary` con los 4 campos
  (`pending_amount` llega como string decimal: parsear a `double`).
- `dashboardProvider` (`FutureProvider.autoDispose`).
- `recentRequestsProvider` con `per_page: 5`. Quitar `allMyRequestsProvider`
  si deja de usarse.
- `home_screen.dart`: reemplazar el cálculo en cliente por `dashboardProvider`.
- `requests_screen.dart`: agregar `('in_sourcing', 'En cotización')` a
  `_filters`.

## Pruebas

- Widget test: con un `DashboardSummary` simulado, se ven las 4 etiquetas y
  los valores (CA-1), incluido `$1,234.50` para `pending_amount: "1234.50"`.
- Widget test: tap en cada contador fija `requestsFilterProvider` al valor
  esperado (CA-4).
- Widget test: chips de `RequestsScreen` incluyen "En cotización" (CA-5).
- Test de repositorio: parsea la respuesta de `/dashboard` (CA-2).
- Widget test: error en `/dashboard` muestra "Reintentar" (CA-8).
- `grep -rn "changes_requested\|reviewing" apps/mobile/lib` sin resultados
  (CA-6).
- Backend ya cubierto: `ApprovalTest` · "dashboard shows pending count…".

## Fuera de alcance

- Lista "Requiere tu atención" y "Primeros pasos" en móvil.
- Cambios al endpoint `/dashboard` o al inicio web.
- Contador de "Rechazadas" en el home (se consulta desde `/solicitudes`).

## Preguntas abiertas

- Ninguna.
