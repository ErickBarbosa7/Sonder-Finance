# Specs — Spec-Driven Development

## Ciclo
1. **Spec** (`spec.md`): qué y por qué. Historias, criterios de aceptación, reglas, UX. Sin código.
2. **Plan** (`plan.md`): cómo. Migraciones, endpoints, componentes, pantallas por app.
3. **Tareas** (`tasks.md`): lista ordenada y verificable, cada una ≤ 1 día.
4. **Implementar** siguiendo tareas. Cada criterio de aceptación → al menos un test.
5. **Verificar**: demo del criterio, checklist cerrado, estado `Hecha`.

Estados de una spec: `Borrador` → `Aprobada` → `En progreso` → `Hecha`.

## Formato de criterios
Gherkin en español:
```
Dado <contexto>
Cuando <acción>
Entonces <resultado observable>
```

## Índice (orden de implementación)

| # | Spec | Apps | Estado |
|---|------|------|-------|
| 000 | [Fundación del proyecto](000-fundacion/spec.md) | todas | Hecha |
| 001 | [Autenticación y empresas](001-autenticacion/spec.md) | todas | Hecha |
| 002 | [Solicitudes de compra](002-solicitudes/spec.md) (recortada) | Mobile, Business | Hecha |
| 003 | [Aprobaciones](003-aprobaciones/spec.md) (recortada) | Business, Mobile | Hecha |
| 004 | [Proveedores y vinculación](004-proveedores/spec.md) (recortada) | Suppliers, Business | Hecha |
| 005 | [RFQ y cotizaciones](005-cotizaciones/spec.md) | Business, Suppliers | Hecha |
| 006 | [Órdenes de compra y recepción](006-ordenes/spec.md) | Business, Suppliers | Hecha |
| 007 | [Notificaciones](007-notificaciones/spec.md) | todas | Hecha |
| 008 | [Estilo del comparador](008-estilo-comparador/spec.md) | Business | Hecha |
| 009 | [Roles simplificados](009-roles-simplificados/spec.md) | todas | Hecha |
| 010 | [Alta de proveedores por la empresa](010-alta-proveedores/spec.md) | Business, Suppliers | Hecha |
| 011 | [Pantallas de acceso](011-login/spec.md) | Business, Suppliers | Hecha |
| 012 | [Cotización capturada por compras](012-cotizacion-capturada/spec.md) | Business, Suppliers | Hecha |
| 013 | [Comparador visual](013-comparador-visual/spec.md) | Business | Hecha |
| 014 | [Ayuda en pantalla](014-ayuda/spec.md) | Business, Suppliers | En progreso |
| 015 | [Solicitud creada desde Business](015-solicitud-desde-business/spec.md) | Business | Hecha |
| 016 | [Editar y quitar proveedores](016-gestion-proveedores/spec.md) | Business | Hecha |
| 017 | [Configuración y accesibilidad](017-configuracion/spec.md) | Business, Suppliers | En progreso |
| 018 | [Landing pública](018-landing/spec.md) | Landing | Hecha |
| 019 | [Registro de empresa y primeros pasos](019-registro-empresa/spec.md) | Landing, Business | Hecha |

### Entregable 2 · Sonder Proveedores (web)
Objetivo: llevar la app de proveedores al mismo nivel de UX que Business. Base ya lista: registro, invitaciones, cotizar, órdenes, ayuda (014), configuración (017), login único (018).

| # | Spec | Apps | Estado |
|---|------|------|-------|
| 020 | [Inicio del proveedor](020-inicio-proveedor/spec.md) | Suppliers | Hecha |
| 021 | [Cotizar más fácil](021-cotizar-mejor/spec.md) | Suppliers | Hecha |
| 022 | [Órdenes y entregas del proveedor](022-ordenes-proveedor/spec.md) | Suppliers | Hecha |
| 023 | [Equipo del proveedor](023-equipo-proveedor/spec.md) | Suppliers | Hecha |
| 024 | [Clientes del proveedor](024-clientes-proveedor/spec.md) | Suppliers | En progreso |
| 026 | [Plantilla visual de Supplier](026-plantilla-proveedores/spec.md) | Suppliers, UI | En progreso |
| 027 | [Mobile · Home del solicitante](027-mobile-home/spec.md) | Mobile | Hecha |
| 028 | [Conexión empresa–proveedor en ambos sentidos](028-conexion-bidireccional/spec.md) | Suppliers, Business, API | En progreso |
| 029 | [Acceso único en el modal de la landing](029-acceso-unico-modal/spec.md) | Landing, Business, Suppliers | En progreso |
| 030 | [Categorías propias](030-categorias-propias/spec.md) | Suppliers, Business, Landing, API | En progreso |
| 031 | [Validación de campos](031-validacion-campos/spec.md) | Landing, Business, Suppliers, Mobile, API | Hecha |

Prioridad sugerida: 026 → 021 → 020 → 022 → 024 → 023 (la plantilla primero; cotizar alimenta el comparador de Business).

026 fija la plantilla visual de Supplier: menú, listas, detalle y estados. 020–024 se construyen encima.

### Rediseño de acceso

| # | Spec | Apps | Estado |
|---|------|------|-------|
| 025 | [Rediseño editorial de landing y acceso](025-rediseno-acceso-landing/spec.md) | Landing | En progreso |

Pendientes heredados que se cierran en este entregable: 014 · T6 (estados vacíos pantalla por pantalla) y 017 · T5 (revisión visual del modo oscuro).

### Mejoras futuras

| # | Spec | Apps | Estado |
|---|------|------|--------|
| 041 | [Panel de super administrador y estadísticas de uso](041-panel-super-admin/spec.md) | API, Admin | Borrador |
| 042 | [Estilo del panel y recorrido de apartados](042-estilo-panel-y-recorrido/spec.md) | API, Business, Suppliers, UI | Hecha |
| 043 | [Formulario de proveedor: diseño y distribución](043-formulario-proveedor/spec.md) | Business | Hecha |
| 044 | [Ordenar y filtrar listas](044-ordenar-y-filtrar-listas/spec.md) | Business, Suppliers, API | Hecha |
| 045 | [Despliegue móvil web](045-despliegue-movil-web/spec.md) | Mobile, repo | Aprobada |
| 046 | [Compra directa sin proveedores registrados](046-compra-directa-sin-proveedores/spec.md) | Business, API | Hecha |
| 047 | [Acceso de usuarios sin depender del correo](047-acceso-usuarios-sin-correo/spec.md) | Business, API, Landing | Hecha |
| 048 | [Organizar notificaciones](048-organizar-notificaciones/spec.md) | API, ui, Business, Suppliers | Hecha |
| 049 | [Selector de fechas reutilizable](049-selector-de-fechas/spec.md) | Business, Suppliers, UI | Aprobada |
| 050 | [Seeder de demostración para probar en producción](050-seeder-demo-produccion/spec.md) | API, docs | Aprobada |
| 051 | [Tema por cuenta y sesión con vencimiento](051-tema-y-sesion/spec.md) | API, Business, Suppliers, Landing, UI, Mobile | Aprobada |
| 052 | [Recepciones solo con mercancía pendiente](052-recepciones-pendientes/spec.md) | API, Business | Aprobada |
| 053 | [Acceso de proveedores sin depender del correo](053-acceso-proveedores-sin-correo/spec.md) | API, Business, Suppliers | Hecha |
| 054 | [Crear la contraseña desde la app móvil](054-cambiar-contrasena-en-app/spec.md) | Mobile, API, Landing | Aprobada |
| 055 | [Recepciones: pendientes y recibidas](055-recepciones-recibidas/spec.md) | Business | Hecha |
| 056 | [Envío de solicitud en la app móvil sin saltos](056-envio-solicitud-movil/spec.md) | Mobile | Aprobada |
| 057 | [Asignar o cambiar el departamento de un usuario](057-asignar-departamento/spec.md) | Business | Aprobada |
| 058 | [Reabrir una orden indicando qué faltó](058-reabrir-orden-con-faltantes/spec.md) | API, Business, Suppliers | Aprobada |
| 059 | [La empresa recibe solo después de que el proveedor entrega](059-recepcion-tras-entrega/spec.md) | API, Business | Aprobada |
| 060 | [Solicitud de cotización abierta sin cotización propia](060-solicitud-sin-cotizacion/spec.md) | Suppliers | Aprobada |
| 061 | [El menú del perfil se cierra solo](061-menu-perfil-cierra/spec.md) | Business, Suppliers | Aprobada |
| 062 | [El contador de Solicitudes de proveedores sigue a los avisos](062-contador-solicitudes-proveedores/spec.md) | Business | Aprobada |
| 063 | [Inicio de sesión claro para quien llega por primera vez](063-login-claro/spec.md) | Landing | Aprobada |
| 064 | [Landing más bonita y atractiva](064-landing-redisenada/spec.md) | Landing | Aprobada |
| 065 | [Tema cálido y sin "Volver a ver las ayudas"](065-tema-calido/spec.md) | Business, Suppliers | Aprobada |
| 066 | [Landing y acceso en azul de marca](066-landing-azul/spec.md) | Landing | Aprobada |
| 067 | [Volver a invitar a un proveedor quitado](067-reinvitar-proveedor/spec.md) | API, Business | Aprobada |
| 068 | [Elegir proveedores al solicitar cotizaciones (escala)](068-invitar-proveedores-rfq/spec.md) | Business | Aprobada |
| 069 | [La re-invitación se puede responder](069-reinvitacion-visible/spec.md) | API | Aprobada |
| 070 | [Condiciones de pago con lista y "Otro"](070-condiciones-pago-lista/spec.md) | Suppliers, Business | Aprobada |
| 071 | [El proveedor no puede surtir una orden](071-proveedor-rechaza-orden/spec.md) | API, Suppliers, Business | Aprobada |
| 072 | [El proveedor puede reenviar lo que faltó en una orden reabierta](072-reabrir-orden-reenvio/spec.md) | API | Aprobada |
| 073 | [Siguiente paso al aprobar una solicitud](073-siguiente-paso-al-aprobar/spec.md) | Business | Aprobada |
| 074 | [Volver a pedir cotizaciones tras cancelar](074-recotizar-tras-cancelar/spec.md) | Business | Aprobada |
| 075 | [El directorio dice cuándo se puede volver a pedir conexión](075-fecha-reintento-conexion/spec.md) | API, Suppliers | Aprobada |
| 076 | [Las unidades deciden si la cantidad acepta decimales](076-unidades-decimales/spec.md) | API, Business, Mobile | Aprobada |

### Distribución

| # | Spec | Apps | Estado |
|---|------|------|--------|
| 040 | [Publicación en Google Play](040-publicacion-play-store/spec.md) | Mobile, API, Landing | Aprobada |

Plantilla: [`_template/spec.md`](_template/spec.md).
