# Sonder · Dirección de diseño (referencias)

Complementa `docs/04-ux-ui.md`. Si hay conflicto, **este documento manda en lo visual**.

## Referencias (descritas en texto, sin imágenes)

### Referencia A · Pantalla de aprobaciones de compras
- **Layout:** barra lateral blanca de unos 200 px a la izquierda, con el logo arriba. Grupos en mayúsculas grises (MAIN, VENDORS, FINANCE). Cada ítem lleva ícono de línea y, si aplica, un contador en gris ("Purchase Requests 12", "Approvals 8"). El ítem activo va en una píldora blanca con borde sutil. Abajo: "Settings" y una tarjeta de usuario (avatar, nombre, rol, chevron).
- **Topbar:** buscador en píldora gris con atajo `⌘K` a la izquierda. A la derecha, íconos circulares de notificación y configuración.
- **Encabezado:** título grande ("Approvals") con subtítulo gris. A la derecha, botón secundario con borde naranja ("Review oldest first").
- **Filtros:** fila de píldoras con contador (Pending (3) · Approved (0) · Rejected (0) · All (3)). La activa va rellena en verde oscuro con texto blanco.
- **Tres tarjetas resumen en fila:**
  1. Dona de estado (73% al centro, segmentos violeta, naranja y amarillo) con leyenda y contadores a la derecha, y la nota "3 require your action".
  2. Valor pendiente: monto grande ($25,900), reparto por departamento en porcentaje y barra horizontal segmentada por color.
  3. Progreso de la sesión: medidor semicircular de barras (42% resuelto, 10 de 12).
- **Barra de herramientas:** buscador con borde, orden "Wait time (Longest)" con chevron y "Select all" a la derecha.
- **Tarjeta de solicitud (patrón clave):**
  - Fila superior: avatar con iniciales, título en negrita, badge de prioridad ("⚡ High Priority" en rojo tenue), "Persona · Depto · Fecha" en gris y descripción en una línea. A la derecha: monto grande en negrita, folio (PR-1042) y "Waiting: 2 days".
  - Fila de aprobación: stepper horizontal sobre fondo gris claro. Paso completado con círculo verde y ✔, paso actual con círculo naranja y número ("Manager · You"), paso futuro en gris ("Finance · CFO"). Flechas entre pasos.
  - Bloque de impacto: anillo de progreso (78%) + "Engineering Budget Impact", con chips "Used: $156,000 · Remaining: $44,000 (verde) · Total: $200,000".
  - Acciones abajo a la izquierda: `✔ Approve` (verde sólido), `✕ Reject` (borde y texto rojo), `💬 Request Changes` (borde gris).
- **Sensación:** fondo crema/gris muy claro, tarjetas blancas con radio de unos 12 px, mucho aire y jerarquía tipográfica fuerte en los montos.

### Referencia B · Dashboard de procurement
- **Layout:** barra lateral blanca con logo (ícono cuadrado azul + "Procurement Management"). Ítems con ícono; el activo va en una píldora azul muy clara con texto azul. Abajo, tarjeta "Need Help? Contact Support →" sobre fondo azul tenue.
- **Encabezado:** título "Procurement Dashboard" + subtítulo. A la derecha: selector "All Departments", selector de rango de fechas con ícono de calendario, campana con punto rojo y usuario (avatar, nombre, rol). Debajo, a la derecha, botón primario azul "+ New Indent".
- **Fila de 6 KPIs:** tarjeta blanca con ícono en círculo de color tenue (azul, violeta, verde, naranja, rojo, azul), etiqueta pequeña, número grande y tendencia "↑ 12.5% vs last month" en verde o "↓" en rojo.
- **Segunda fila, 3 columnas:**
  1. Gasto en el tiempo: gráfica de línea azul con área degradada, puntos y el último valor etiquetado. Debajo, bloque de utilización de presupuesto (68% + barra + monto presupuestado vs utilizado).
  2. Gasto por categoría: dona grande con el total al centro y leyenda con monto y porcentaje. Link "View full report →".
  3. Pipeline de compras: lista vertical con ícono de color por etapa (Indents, RFQs, POs, GRNs, Invoices, Payments) y conteo alineado a la derecha.
- **Tercera fila, 3 columnas:**
  1. Órdenes recientes: tabla compacta (ícono, folio, proveedor, categoría, fecha, monto, badge Received / Partially Received / Pending).
  2. Top proveedores: ranking numerado con monto y barra azul proporcional.
  3. Próximas entregas: bloque de fecha (día grande y mes) + descripción + folio · proveedor + badge (In Transit, Pending, Confirmed).
- **Franja inferior:** banda azul muy tenue con 5 métricas secundarias en línea (ciclo promedio de compra, ahorro, contratos por vencer, facturas vencidas, gasto vs mes anterior), cada una con ícono de línea.
- **Sensación:** azul como color de acción, fondo gris-azulado muy claro, tarjetas blancas con borde sutil, densidad de información media-alta pero ordenada en cuadrícula de 3 columnas.

### Referencia C · Tabla de staff (`prototipos/image.png`)
- **Resumen:** una sola tarjeta con 4 KPIs separados por líneas verticales; cada uno con ícono en círculo tenue, etiqueta, número grande y nota gris.
- **Filtros:** píldoras con punto de color y borde sutil; "All" activa. A la derecha, botón "Filter" y buscador.
- **Tabla:** encabezados grises pequeños, filas compactas con avatar, chips con borde de color, estado en chip tenue y acción "View ›" en botón azul claro. Grupos de filas con subtítulo gris.
- **Paginación** centrada abajo. **Sensación:** densa, limpia, bordes finos, mucho blanco.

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
| Dashboard Business | Referencia B: KPIs (solicitudes pendientes, RFQ abiertas, cotizaciones recibidas, órdenes en curso, gasto del mes, ahorro), pipeline Solicitud → RFQ → Cotización → OC → Recepción, OC recientes, proveedores principales |
| Aprobaciones | Referencia A: dona de estado, valor pendiente por departamento y tarjetas accionables |
| **Comparador de cotizaciones** | Estilo de tarjeta de la referencia A + tabla de la referencia B: una columna por proveedor con total grande, días de entrega, condiciones, etiquetas "Mejor precio" y "Entrega más rápida", y la diferencia contra el mejor (+$1,000 / +4.8%). Botón "Seleccionar" por proveedor |
| Suppliers · Inicio | KPIs (RFQ nuevas, cotizaciones enviadas, tasa de adjudicación, órdenes activas) + lista de RFQ con fecha límite resaltada |
| Mobile | Lenguaje de tarjetas de la referencia A adaptado: tarjeta por solicitud con monto, badge y stepper vertical en el detalle |

## Landing y acceso (spec 020)
- Dirección editorial de producto: jerarquía tipográfica, reglas de 1 px y datos del comparador.
- Prohibido en estas pantallas: orbes con `blur-3xl`, degradados vistosos, tarjetas rotadas, `shadow-2xl` y copys de marketing.
- Hero: titular concreto sobre pedir, autorizar y comparar. Una sola maqueta del comparador, derivada de montos reales.
- Cómo funciona: lista numerada con responsable. Empresas y proveedores: dos columnas con lista y regla.
- Acceso y registro: panel `navy-900` con retícula sutil, etiqueta de app, “Sonder” a 48–56 px y frase de spec 011. Formulario en tarjeta blanca sobre `slate-50`.
- Escala 14/16/20/28/40 con Inter. Números tabulares en montos.

## Qué NO copiar
Marca, nombres, logotipos ni textos de las referencias. Solo patrones de layout y jerarquía.

## Landing y acceso (spec 025)

Landing, login y registro adoptan la paleta Alpine Sage (DM Sans/DM Mono, `--bg`, `--accent`). Tokens y reglas en `design/alpine-sage.md`; fuente de verdad técnica en `ui/src/lib/styles/sonder.css`.
