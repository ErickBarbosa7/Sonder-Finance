# Sonder · Dirección de diseño (referencias)

Complementa `docs/04-ux-ui.md`. Si hay conflicto, **este documento manda en lo visual**.

## Referencias
| Archivo (guardar en `design/referencias/`) | Qué tomamos |
|---|---|
| `ref-01-approvals.png` (BuyOps · Approvals) | Lista de aprobación en tarjetas, flujo de aprobación con pasos, impacto en presupuesto, filtros tipo píldora, botones Aprobar / Rechazar / Pedir cambios |
| `ref-02-dashboard.png` (Procurement Dashboard) | Fila de KPIs con ícono en círculo de color y variación vs. periodo anterior, gráficas de gasto, pipeline de compras, tablas compactas con "Ver todo →", próximas entregas |

## Lenguaje visual
- **SaaS claro y aireado.** Fondo `slate-50`, superficies blancas, bordes `slate-200` de 1 px, sombras casi nulas.
- **Barra lateral clara** (blanca), no oscura. Ítem activo: fondo `primary-50`, texto `primary-700` y una barra de 3 px a la izquierda. Grupos con título pequeño en mayúsculas (PRINCIPAL, ABASTECIMIENTO, ADMINISTRACIÓN). Contador junto al ítem cuando hay pendientes (p. ej. "Aprobaciones 8").
- **Usuario abajo en la barra lateral** (avatar, nombre, rol) y tarjeta de ayuda opcional.
- **Topbar:** buscador con atajo `⌘K`, filtros globales (departamento, rango de fechas), campana con punto rojo y avatar.
- **Encabezado de página:** título 24–28 px semibold, subtítulo gris, una acción primaria a la derecha ("+ Nueva solicitud").
- **Navy** (`navy-900`) se usa para títulos, cifras grandes y el logotipo, no como fondo de la barra lateral.

## Componentes clave

### KPI (stat card)
Ícono de 40 px en círculo con fondo tenue (`primary-50`, `violet-50`, `emerald-50`, `amber-50`, `rose-50`) · etiqueta gris 13 px · valor 24 px semibold tabular · tendencia "↑ 12.5% vs mes anterior" en verde o rojo.

### Filtros píldora
Segmented control con contador: `Pendientes (3) · Aprobadas (0) · Rechazadas (0) · Todas (3)`. Activo con fondo `navy-900` y texto blanco.

### Tarjeta de solicitud / cotización (lista accionable)
- Izquierda: avatar con iniciales, título, badge de prioridad ("⚡ Alta"), solicitante · departamento · fecha y descripción en una línea.
- Derecha: monto grande, folio y tiempo de espera ("Esperando: 2 días").
- Centro: **stepper horizontal** de la línea de tiempo (✔ completado en verde, paso actual en color, pasos futuros en gris).
- Pie: acciones: `✔ Aprobar` (verde sólido), `✕ Rechazar` (borde rojo), `💬 Pedir cambios` (secundario).

### Gráficas
- Dona con porcentaje al centro y leyenda a la derecha (estado de aprobaciones, gasto por categoría).
- Línea con área degradada para el gasto en el tiempo.
- Barra de progreso para la utilización de presupuesto o el avance de entrega.
- Paleta categórica: azul `#3B82F6`, violeta `#8B5CF6`, verde `#10B981`, ámbar `#F59E0B`, rosa `#F43F5E`, gris `#94A3B8`.
- Librería: `ng-apexcharts` o Chart.js (decidir en la spec del dashboard).

### Tablas compactas en el dashboard
Ícono o miniatura + folio, proveedor, categoría, fecha, monto (alineado a la derecha) y badge de estado. Pie con "Ver todas las órdenes →".

### Próximas entregas
Bloque de fecha (día grande y mes) + descripción + folio · proveedor + badge ("En tránsito", "Confirmada").

## Aplicación a Sonder (prioridad: cotizaciones)
| Pantalla | Basada en |
|---|---|
| Dashboard Business | ref-02: KPIs (solicitudes pendientes, RFQ abiertas, cotizaciones recibidas, órdenes en curso, gasto del mes, ahorro), pipeline Solicitud → RFQ → Cotización → OC → Recepción, OC recientes, proveedores principales |
| Aprobaciones | ref-01 tal cual: dona de estado, valor pendiente por departamento y tarjetas accionables |
| **Comparador de cotizaciones** | Estilo de tarjeta de ref-01 + tabla de ref-02: una columna por proveedor con total grande, días de entrega, condiciones, etiquetas "Mejor precio" y "Entrega más rápida", y la diferencia contra el mejor (+$1,000 / +4.8%). Botón "Seleccionar" por proveedor |
| Suppliers · Inicio | KPIs (RFQ nuevas, cotizaciones enviadas, tasa de adjudicación, órdenes activas) + lista de RFQ con fecha límite resaltada |
| Mobile | Lenguaje de tarjetas de ref-01 adaptado: tarjeta por solicitud con monto, badge y stepper vertical en el detalle |

## Qué NO copiar
Marca, nombres, logotipos ni textos de las referencias. Solo patrones de layout y jerarquía.
