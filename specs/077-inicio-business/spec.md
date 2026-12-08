# 077 · Inicio de Business completo

**Estado:** Hecha (aprobada por Erick el 2026-12-08) · **Apps:** Business, API · **Depende de:** 003, 004, 005, 006, 019, 039

## Objetivo
El inicio de Business hoy solo muestra solicitudes. `docs/04-ux-ui.md` pide KPIs de todo el flujo (solicitudes, cotizaciones, órdenes, gasto) y una lista "Requiere tu atención" más amplia. Esta spec cierra esa brecha y pone al frente las cotizaciones listas para comparar, que son el corazón de Sonder.

## Historias de usuario
- Como admin o compras, quiero ver de un vistazo cuántas solicitudes, cotizaciones y órdenes están en curso, para saber dónde está el trabajo.
- Como admin o compras, quiero saber qué RFQ ya tienen cotizaciones para comparar, para decidir sin buscarlas.
- Como admin, quiero ver el gasto del mes, para controlar el presupuesto.
- Como cualquier usuario, quiero ver la actividad reciente de mi empresa, para enterarme de lo que cambió.

## Criterios de aceptación
**CA-1** Dado un usuario con acceso a cotizaciones, cuando abre Inicio, entonces ve 4 KPIs: "Por aprobar" (solicitudes `pending`), "Cotizaciones abiertas" (RFQ `open`), "Órdenes en curso" (órdenes `issued`, `accepted`, `in_progress`, `delivered`) y "Gasto del mes" (suma de `total` de órdenes emitidas en el mes calendario actual, sin `draft` ni `declined`).

**CA-2** Dado un RFQ `open` con al menos una cotización `submitted`, cuando el usuario de compras o admin abre Inicio, entonces aparece en "Requiere tu atención" con folio, título, número de cotizaciones recibidas y acción "Comparar" que lleva al comparador (spec 005).

**CA-3** Dado un admin con solicitudes `pending` de otros usuarios, cuando abre Inicio, entonces siguen apareciendo en "Requiere tu atención" con aprobar y rechazar (comportamiento actual).

**CA-4** Dado una orden `delivered` sin recepción completa, cuando el usuario con permiso de recepción abre Inicio, entonces aparece en "Requiere tu atención" con acción "Registrar recepción".

**CA-5** Dado cualquier usuario, cuando abre Inicio, entonces ve "Actividad reciente" con sus últimas 8 notificaciones (texto, fecha relativa y enlace al recurso).

**CA-6** Dado datos de otra empresa, cuando se calcula el dashboard, entonces ningún KPI, elemento de atención ni actividad incluye datos ajenos (filtro por `company_id` en backend).

**CA-7** Dado un usuario sin permiso sobre cotizaciones u órdenes, cuando abre Inicio, entonces el API no envía esos KPIs ni elementos, y la UI no muestra sus tarjetas.

**CA-8** Dado un aviso en tiempo real de solicitud, cotización u orden (spec 039), cuando llega, entonces el inicio se recarga.

## Reglas de negocio
- RN-1: Los límites (5 elementos por grupo de atención, 8 de actividad) son constantes con nombre en el API.
- RN-2: Los estados que cuentan como "en curso" y "gasto" se definen en métodos del enum `OrderStatus`, no en listas sueltas.
- RN-3: El gasto del mes usa la zona horaria de la app (`config('app.timezone')`).
- RN-4: El cálculo vive en una acción `BuildBusinessDashboard` (igual que `BuildSupplierDashboard`); el controlador solo responde.
- RN-5: "Primeros pasos" (spec 019 · CA-5) se conserva sin cambios.

## UX
- Orden: encabezado, Primeros pasos (si aplica), KPIs, "Requiere tu atención" agrupado (Cotizaciones para comparar primero, luego Aprobaciones, luego Recepciones), "Actividad reciente".
- Grupo de cotizaciones con el acento visual más fuerte: es la acción principal.
- Carga: skeletons. Vacío de atención: "Todo al día". Vacío de actividad: "Aún no hay movimientos".
- Colores y tamaños solo con tokens de `sonder.css`.

## Fuera de alcance
- Gráficas o comparativos históricos de gasto.
- Filtros por departamento o rango de fechas.
- Panel de super admin (spec 041).
- Cambios al inicio de Suppliers o Mobile.

## Preguntas abiertas
- Ninguna.
