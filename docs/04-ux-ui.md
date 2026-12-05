# 04 · UX/UI y sistema de diseño

> Dirección visual y referencias: [`design/design.md`](../design/design.md). Esa guía manda en lo visual (barra lateral clara, KPIs con ícono, tarjetas accionables).

## Principios
1. **Claridad sobre decoración.** Cada pantalla responde: ¿dónde estoy?, ¿qué está pendiente?, ¿qué hago ahora?
2. **Estado siempre visible.** Cada solicitud, cotización y orden muestra su estado con badge + línea de tiempo.
3. **Una acción principal por pantalla.** Un solo botón primario.
4. **Prevenir errores antes que mostrarlos.** Validación en línea, valores por defecto, confirmar acciones destructivas.
5. **Feedback inmediato.** Toda acción muestra carga, éxito o error en < 100 ms (estado optimista o skeleton).
6. **Accesible por defecto.** WCAG 2.2 AA.

## Marca
- Nombre: **Sonder**. Tono: profesional, cercano, directo. Tutear al usuario ("Crea tu solicitud").
- Logotipo: wordmark `sonder.` en minúsculas, peso 700.

## Tokens de diseño
Definidos una vez y compartidos: CSS variables / Tailwind `@theme` en web; `ThemeData` en Flutter.

### Color
| Token | Hex | Uso |
|------|-----|-----|
| `navy-900` | `#0B1B3A` | Sidebar, encabezados, texto fuerte |
| `primary-600` | `#2563EB` | Acción primaria, links, foco |
| `primary-50` | `#EFF6FF` | Fondos seleccionados |
| `gray-50` / `gray-100` | `#F8FAFC` / `#F1F5F9` | Fondo de app / superficies |
| `gray-500` | `#64748B` | Texto secundario |
| `gray-900` | `#0F172A` | Texto principal |
| `success-600` | `#16A34A` | Aprobado, entregado |
| `warning-500` | `#F59E0B` | Pendiente, por vencer |
| `danger-600` | `#DC2626` | Rechazado, error |

Contraste mínimo 4.5:1 en texto. El color nunca es el único indicador: badges llevan texto e ícono.

### Estados → badge
| Estado | Color | Texto |
|-------|-------|------|
| draft | gris | Borrador |
| pending | ámbar | Pendiente |
| changes_requested | ámbar | Cambios solicitados |
| approved / selected / accepted | verde | Aprobada / Seleccionada / Aceptada |
| rejected / cancelled | rojo | Rechazada / Cancelada |
| in_sourcing / in_progress | azul | En cotización / En proceso |
| delivered / completed / closed | verde oscuro | Entregada / Completada / Cerrada |

### Tipografía
Inter. Escala: 12 / 14 (cuerpo web) / 16 (cuerpo móvil) / 20 / 24 / 30. Números tabulares (`font-variant-numeric: tabular-nums`) en montos y tablas.

### Espaciado y forma
Escala de 4 px (4, 8, 12, 16, 24, 32, 48). Radio: 8 px controles, 12 px tarjetas. Sombras suaves solo en elementos flotantes.

### Íconos
Lucide (web: `@lucide/angular`; Flutter: `lucide_icons_flutter`). Trazo 1.5–2 px, 20 px por defecto.

## Web (Business y Suppliers)

### Layout
- Sidebar izquierda fija clara (ver design/design.md) colapsable + topbar con búsqueda, selector de empresa, notificaciones y avatar.
- Contenido máx. 1280 px. Breadcrumbs en pantallas de detalle.
- Responsive: usable en tablet (≥ 768 px); en móvil, sidebar en drawer.

### Patrones
| Patrón | Regla |
|-------|------|
| Listas | Tabla con filtros arriba (estado, fecha, búsqueda), paginación, fila clicable al detalle. Filtros persistidos en URL |
| Detalle | Encabezado (folio, estado, acciones) + pestañas o secciones + panel lateral de línea de tiempo/comentarios |
| Formularios | Una columna, labels arriba, ayuda debajo, error en línea al salir del campo, botón primario a la derecha abajo |
| Comparador | Tabla con proveedores en columnas, filas por ítem + total, entrega, pago. Resaltar mejor precio y mejor entrega, sin seleccionar automático |
| Estados vacíos | Ilustración simple + texto explicativo + acción ("Aún no tienes proveedores. Invita al primero") |
| Carga | Skeletons, no spinners de página completa |
| Confirmaciones | Modal solo para destructivo/irreversible. Rechazo exige motivo |
| Notificaciones | Toast (éxito 4 s, error persiste hasta cerrar) + campana con contador |

### Dashboard Business
KPIs (solicitudes pendientes de aprobar, cotizaciones abiertas, órdenes en curso, gasto del mes) + lista "Requiere tu atención" + actividad reciente.

### Suppliers — onboarding
Registro en 2 pasos (cuenta → datos de empresa) con barra de progreso. Tras registro, checklist "Completa tu perfil".

### Suppliers — plantilla
Reglas de la spec 026, aplicadas por Inicio, Cotizaciones, Órdenes, Empresas, Perfil y Configuración.

- Menú en tres grupos: Principal (Inicio, Cotizaciones, Órdenes), Relación (Empresas) y Cuenta (Perfil de empresa, Configuración).
- Listas con `sd-list-toolbar`: búsqueda por empresa, folio o título, contador de resultados y espacio para filtros por estado cuando existan.
- Renglones con `sd-record-row` dentro de `sd-record-list`: ícono, empresa y folio, título, dato secundario y cierre con monto y estado. Todo el renglón navega y en móvil se apila.
- Detalle con `sd-detail-frame`: regreso a la lista, encabezado con título y acciones, y panel lateral opcional.
- Estados: skeleton al cargar, vacío con acción y "Sin resultados" cuando la búsqueda no encuentra nada.
- Business y Landing no cambian: los componentes nuevos son aditivos.

### Landing y acceso
La landing pública y el acceso único siguen la dirección editorial de `design/design.md` (spec 025). Sin orbes, tarjetas rotadas ni sombras grandes. La maqueta del comparador usa una sola fuente de datos; el panel de acceso usa la frase concreta de la app.

## Móvil (Sonder Mobile)

### Navegación
Bottom navigation de 4 destinos: **Inicio**, **Solicitudes**, **Notificaciones**, **Perfil**. FAB "+ Nueva solicitud" en Inicio y Solicitudes.

### Reglas móviles
- Áreas táctiles ≥ 48×48 dp. Texto base 16 sp. Respeta tamaño de fuente del sistema.
- Acción principal en zona inferior (alcance del pulgar).
- Nueva solicitud como flujo de pasos: 1) Qué necesitas (ítems) 2) Detalles (prioridad, fecha, justificación) 3) Adjuntos 4) Revisar y enviar.
- Guardado automático de borrador.
- Adjuntar desde cámara o galería; comprimir imagen antes de subir (máx. 1600 px).
- Pull-to-refresh en listas. Estados vacíos, error con "Reintentar" y sin conexión.
- Detalle de solicitud con línea de tiempo vertical de estados (quién y cuándo).
- Material 3 con tokens de Sonder. Modo oscuro opcional.

## Pantallas MVP
| App | Pantallas |
|-----|----------|
| Business | Login, Dashboard, Solicitudes (lista/detalle), RFQ (crear/detalle/comparar), Órdenes (lista/detalle/recepción), Proveedores (directorio/invitar), Usuarios, Departamentos, Empresa |
| Suppliers | Registro, Login, Dashboard, Perfil, Invitaciones, RFQ (lista/detalle/cotizar), Órdenes (lista/detalle) |
| Mobile | Splash, Login, Recuperar acceso, Inicio, Nueva solicitud (4 pasos), Mis solicitudes, Detalle, Notificaciones, Perfil |

## Microcopy
- Botones con verbo: "Aprobar solicitud", no "Aceptar".
- Errores dicen qué pasó y cómo resolver: "La cantidad debe ser mayor a 0".
- Fechas relativas en listas ("hace 2 h"), absolutas en detalle ("30 nov 2026, 14:20").
- Montos: `$21,000.00 MXN`.

## Identidad del panel
El `sd-shell` muestra bajo el logo un bloque "Panel de **Proveedores**" (ícono de camión) o "Panel de **Empresas**" (ícono de edificio), y en móvil el nombre junto al botón de menú. Así quien tiene ambas cuentas sabe en qué panel está.

## Conexión en ambos sentidos (spec 028)
- Suppliers, Empresas: pestañas Mis clientes, Invitaciones, Descubrir y Enviadas. Descubrir lista empresas visibles con "Pedir conexión" y un mensaje de hasta 300 caracteres.
- Business, Mi empresa: interruptor "Visible para proveedores" (apagado por defecto, solo admin) con categorías que compra y una descripción corta.
- Business, Proveedores: pestaña Solicitudes con Aceptar y Rechazar (admin y comprador).

## Acceso único (spec 029)
- Entrar, crear cuenta y recuperar contraseña viven en un solo modal de la landing. Dos pestañas (Iniciar sesión, Crear cuenta) y un selector de tipo: «Soy una empresa y quiero comprar» o «Soy un proveedor y quiero vender».
- Crear cuenta de empresa: 2 pasos. Crear cuenta de proveedor: 3 pasos cortos (tu cuenta, tu negocio, qué vendes).
- Los textos dicen qué va a pasar («Entra a tu cuenta», «¿Aún no tienes cuenta? Crea tu cuenta de proveedor»). No se usan etiquetas internas como «Proveedor nuevo».
- Business y Suppliers ya no tienen pantallas de acceso: `/login`, `/registro`, `/recuperar` y `/restablecer` redirigen a la landing conservando token, correo y `volver`.
- En móvil el modal ocupa toda la pantalla y se desplaza.

## Clientes del proveedor (spec 024)
- Suppliers: "Clientes" reemplaza a "Empresas". Pestañas Activos, Invitaciones y Anteriores (rechazadas o quitadas), más Descubrir y Enviadas (028). La pestaña se puede enlazar con `?vista=`.
- Cada cliente activo muestra desde cuándo trabajan juntos, solicitudes recibidas, cotizaciones ganadas y órdenes en curso. Al tocarlo se abre su detalle con sus solicitudes y órdenes.
- La ruta `/invitaciones` redirige a `/clientes?vista=invitaciones` para no romper avisos guardados.

## Categorías propias (spec 030)
- Donde se elige una categoría hay "+ Otra categoría": se escribe, se agrega como un chip más (2 a 40 caracteres, solo letras, números y espacios) y cuenta dentro del tope de 6 del proveedor.
- Si lo escrito coincide con una categoría de la lista se usa esa; no se admiten repetidas. Los filtros por categoría siguen siendo los de la lista; la búsqueda por texto sí encuentra las propias.
- Aplica al registro y perfil del proveedor, al alta de proveedor por la empresa y a "¿Qué compras?" de Mi empresa.

## Equipo del proveedor (spec 023)
- Suppliers, Cuenta, "Equipo": lista de personas con estado (Activa, Invitación pendiente, Desactivada), invitar por correo, reenviar la invitación, desactivar y activar.
- No hay roles: todas las personas ven lo mismo. La cuenta siempre conserva al menos una persona activa. Desactivar cierra la sesión de esa persona y le impide entrar; su historial se conserva.

## Ordenar y filtrar listas (spec 044)
- Cada lista web lleva `sd-list-controls`: "Ordenar" (Más recientes por defecto, Más antiguas, Nombre A–Z/Z–A y Monto mayor/menor donde hay monto) y "Fecha" (Cualquiera, Hoy, Últimos 7 días, Últimos 30 días, Este mes, Personalizado con Desde/Hasta).
- Los filtros activos se muestran como chips que se pueden quitar, más "Limpiar filtros". Sin resultados: "Sin resultados con estos filtros" con botón para limpiar.
- El estado vive en la URL (`orden`, `fecha`, `desde`, `hasta`).
- Las listas paginadas (solicitudes, cotizaciones y órdenes de Business) ordenan y filtran en el API (`sort`, `from`, `to`), siempre dentro de la empresa. Las demás lo hacen en el cliente. El orden por nombre respeta acentos y ñ.
- Usuarios y departamentos solo ordenan (no tienen fecha visible). "Mis proveedores" suma el filtro por categoría.
- Solo web; la app móvil queda fuera.
