# 041 · Panel de super administrador y estadísticas de uso

**Estado:** Borrador · **Apps:** API, Admin (nueva) · **Depende de:** 001, 002, 003, 005, 006, 019, 035, 040

## Objetivo
Dar a Erick una vista interna, segura y agregada de cómo se usa Sonder —empresas activas, solicitudes, aprobaciones, cotizaciones, órdenes y funciones más usadas— para priorizar producto sin entrar a los datos operativos de cada empresa.

## Contexto
Hoy no existe un rol fuera de las empresas ni una vista global del uso. Los datos viven en las tablas operativas y no hay eventos de producto. Este panel es solo para el equipo de Sonder: no lo ven empresas ni proveedores.

## Historias de usuario
- Como Erick (super admin), quiero ver cuántas empresas y usuarios están activos, para saber si el producto se está usando.
- Como Erick, quiero ver el embudo solicitud → aprobación → cotización → orden, para detectar dónde se atora el flujo.
- Como Erick, quiero ver qué funciones se usan más y cuáles casi no, para decidir qué mejorar después.
- Como Erick, quiero filtrar por periodo y comparar contra el periodo anterior, para entender si vamos mejor o peor.
- Como Erick, quiero que el panel no exponga datos personales de empleados ni información sensible de las empresas.

## Alcance del MVP
- App nueva `apps/web/projects/admin` (Angular standalone), separada de Business y Suppliers, accesible por URL directa y sin enlaces desde la landing.
- Rol `super_admin` separado de los roles de empresa; solo Erick (o quien él autorice).
- Endpoints `/v1/admin/...` de solo lectura con `auth:sanctum`, middleware `super_admin`, límite de peticiones y auditoría.
- Métricas:
  - Empresas registradas, nuevas y activas (con al menos una solicitud en el periodo).
  - Usuarios activos por app: Business, Suppliers y Mobile (DAU/WAU/MAU).
  - Solicitudes creadas, aprobadas, rechazadas, pendientes y canceladas.
  - RFQ creadas, cotizaciones recibidas, comparaciones vistas y órdenes emitidas.
  - Embudo y tiempos promedio: solicitud → aprobación, RFQ → primera cotización, comparación → orden.
  - Funciones más usadas (eventos de producto) y empresas con más actividad.
  - Últimos accesos y errores agregados, sin datos personales.
- Filtros: rango de fechas (7 días, 30 días, 90 días, 12 meses y personalizado), app y empresa.
- Exportación CSV de las tablas visibles.
- Gráficas simples de barras y líneas, sin servicio externo de analítica.

## Fuera de alcance
- Data warehouse, ETL, Looker, Metabase o herramientas de BI.
- Facturación, planes, ingresos o métricas comerciales.
- Impersonar empresas o ver registros operativos fila por fila.
- Alertas automáticas, correos programados o notificaciones push.
- Tiempo real (el panel se actualiza al recargar).
- Publicación de esta app en tiendas.

## Criterios de aceptación
**CA-1** Dado un visitante sin sesión, cuando llama a un endpoint `/v1/admin/...`, entonces recibe 401.
**CA-2** Dado un usuario de empresa o proveedor con sesión válida, cuando llama a un endpoint `/v1/admin/...`, entonces recibe 403.
**CA-3** Dado el super admin, cuando abre el panel, entonces ve el resumen del periodo por defecto (30 días) con empresas, usuarios, solicitudes, RFQ, cotizaciones y órdenes.
**CA-4** Dado el panel, cuando cambia el rango de fechas o la app, entonces todas las métricas se recalculan y muestran la comparación contra el periodo anterior.
**CA-5** Dado un conjunto de datos de prueba, cuando se consulta el embudo, entonces los porcentajes de conversión y los tiempos promedio coinciden con los datos sembrados.
**CA-6** Dado el panel de funciones, cuando se abre, entonces muestra el conteo de eventos por función y no muestra nombres, correos ni teléfonos de empleados.
**CA-7** Dado un filtro activo, cuando se exporta, entonces el CSV contiene solo las filas agregadas de ese filtro y respeta el formato es-MX.
**CA-8** Dado cualquier acceso a un endpoint de admin, entonces se escribe un registro de auditoría (usuario, endpoint, filtros, IP y fecha) que no se puede editar desde el panel.
**CA-9** Dado un volumen de 12 meses y 100 empresas, cuando se abre el resumen, entonces responde en menos de 2 segundos con los índices o vistas materializadas definidos.
**CA-10** Dado el repositorio, cuando se ejecutan las pruebas de API y el build de `admin`, entonces pasan sin errores.
**CA-11** Dado el modelo de permisos, cuando se revisa, entonces `super_admin` no es un rol de empresa y no se puede asignar desde la interfaz de Business.
**CA-12** Existe un runbook en `docs/` que explica cómo crear el primer super admin, rotar su contraseña y revisar la auditoría.

## Reglas de negocio
- RN-1 `super_admin` es un permiso separado de los roles de empresa; no se mezcla con `admin`, `buyer`, `requester` ni roles de proveedor.
- RN-2 Todos los endpoints de admin son de solo lectura en el MVP; no mutan datos operativos.
- RN-3 Las respuestas son agregadas: nunca incluyen nombre, correo, teléfono ni RFC de personas. Los nombres de empresa solo se muestran si Erick lo aprueba.
- RN-4 Los endpoints existentes de empresas y proveedores no cambian: siguen filtrando por `company_id`. El acceso global vive solo en `/v1/admin/...`.
- RN-5 La auditoría es append-only y se conserva al menos 12 meses.
- RN-6 Las fechas se calculan en `America/Mexico_City`; los rangos son inclusivos.
- RN-7 Los eventos de producto tienen nombres versionados y documentados; no se renombran sin migración.
- RN-8 Los eventos crudos se conservan 13 meses; los agregados pueden conservarse más.
- RN-9 El acceso al panel exige contraseña fuerte, límite de intentos, sesión corta y segundo factor (TOTP) para el super admin.
- RN-10 El panel no se enlaza desde la landing ni desde las apps de empresas/proveedores.

## UX
- Login propio, con el mismo estilo editorial de Sonder y sin registro.
- Pantalla de resumen: tarjetas de métricas, embudo y serie de tiempo.
- Pantalla de funciones: barras horizontales por evento y tabla de empresas con más actividad.
- Filtros persistentes en la URL para poder compartir una vista.
- Estados vacíos claros cuando no hay datos en el periodo.
- Exportar visible solo cuando hay datos.

## Datos y arquitectura (para el plan)
- Fuentes existentes: `companies`, `users`, `company_user`, `purchase_requests`, `rfqs`, `quotations`, `purchase_orders`, `notifications`.
- Tabla nueva `usage_events`: `id`, `company_id`, `user_id` (nullable), `app`, `event`, `metadata` JSON sin PII, `occurred_at` e índices por fecha, empresa y evento.
- Tabla nueva `admin_audit_logs`: `id`, `user_id`, `endpoint`, `filters` JSON, `ip`, `created_at`.
- Endpoints propuestos: `/v1/admin/metrics/overview`, `/funnel`, `/features`, `/companies`, `/export`.
- Alternativa a evaluar: calcular el MVP solo con las tablas operativas y agregar `usage_events` únicamente para vistas y acciones que hoy no se registran.
- Rendimiento: índices por `created_at` y `company_id`; vistas materializadas o caché de 5 minutos si hace falta.

## Riesgos
- Exponer datos entre empresas por un filtro mal aplicado. Mitigación: endpoints separados, pruebas de autorización y revisión de consultas.
- Instrumentar demasiados eventos y ensuciar el código. Mitigación: lista corta de eventos del MVP y una capa común.
- Métricas que no cuadran con la operación. Mitigación: pruebas con datos sembrados y definiciones documentadas.
- Costo de consultas sobre tablas grandes. Mitigación: índices, agregados y caché.
- Seguridad del super admin. Mitigación: 2FA, sesión corta, auditoría y sin enlaces públicos.

## Preguntas abiertas
- ¿App separada `admin` o sección protegida dentro de Business?
- ¿Qué métricas son prioritarias para la primera versión: embudo, funciones o empresas activas?
- ¿Los nombres de empresa se muestran o solo identificadores?
- ¿El segundo factor entra en el MVP o en una segunda iteración?
- ¿Subdominio definitivo (por ejemplo, `admin.sonder.mx`) y dónde se despliega?
- ¿Se incluyen métricas separadas de proveedores o solo el agregado de la empresa?

## Notas
- Esta spec queda en `Borrador`. Antes de implementar se escribe `plan.md`, se aprueba y se crea `tasks.md`.
- No se implementa nada de este alcance hasta que Erick apruebe la spec.
