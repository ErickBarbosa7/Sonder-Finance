# 026 · Plantilla visual de Supplier

**Estado:** En progreso · **Apps:** Suppliers, UI · **Depende de:** 004, 005, 006, 014, 017 · **Entregable:** 2 (Sonder Proveedores)

## Objetivo

Dar a Sonder Proveedores el mismo marco visual que Business: navegación agrupada, listas con barra de búsqueda, renglones homogéneos y pantallas de detalle con regreso claro. Las specs 020–024 se construyen encima de esta plantilla.

## Historias de usuario

- Como proveedor, quiero reconocer dónde estoy y qué puedo hacer en cada pantalla, para no aprender la interfaz dos veces.
- Como proveedor, quiero encontrar una solicitud, orden o empresa por nombre o folio, para llegar rápido a lo que me urge.
- Como equipo de Sonder, quiero un solo marco reutilizable, para que cada pantalla nueva de 020–024 no repita estilos.

## Criterios de aceptación

**CA-1** Dado cualquier pantalla autenticada, Entonces el menú lateral muestra tres grupos: Principal (Inicio, Cotizaciones, Órdenes), Relación (Empresas) y Cuenta (Perfil de empresa, Configuración). Configuración es alcanzable desde el menú. La entrada activa lleva `aria-current="page"`.

**CA-2** Dado una lista, Entonces la barra superior tiene búsqueda con etiqueta accesible, espacio para filtros y espacio para acción primaria, y un contador opcional de resultados.

**CA-3** Dado una lista con datos cargados, Cuando escribo empresa, folio o título, Entonces se filtra al instante sin recargar. Si nada coincide, veo "Sin resultados" con acción para limpiar la búsqueda.

**CA-4** Dado una lista, Entonces cada renglón muestra ícono, empresa y folio, título, dato secundario, estado, monto cuando aplica y chevron. El renglón completo navega al detalle, se apila en móvil y responde a teclado con foco visible.

**CA-5** Dado un detalle de cotización u orden, Entonces hay regreso a su lista, encabezado con título y acciones, y cuerpo en una o dos columnas según el contenido.

**CA-6** Dado una lista, Entonces el estado de carga usa `sd-skeleton`, el vacío usa `sd-empty-state` con una acción y el error muestra mensaje y botón de volver.

**CA-7** Dado Business y Landing, Entonces no cambian: los componentes nuevos son aditivos y `npm test` completo sigue pasando.

**CA-8** Dado 390 px y 1440 px, Entonces la plantilla se adapta sin desbordes; respeta modo oscuro y WCAG 2.2 AA.

## Reglas de negocio

- Sin endpoints nuevos ni cambios de contrato con Business.
- La búsqueda filtra del lado del cliente sobre los datos ya cargados.
- Los filtros segmentados por estado llegan con 021; aquí solo el marco.
- Los estilos viven en `ui`; Suppliers no duplica clases de listas.
- Los tokens de `sonder.css` no cambian.

## UX

- Cabecera: título 24 px, descripción 14 px, acciones a la derecha.
- Barra de lista: búsqueda máxima de 384 px, filtros y acción alineados, separación de 12 px.
- Renglón: borde `slate-200`, radio de tarjeta, relleno 16–20 px, hover con sombra suave.
- Detalle: columna principal de dos tercios y panel lateral de uno, con separación de 24 px.
- Números en `tabular-nums`. Sin sombras grandes ni degradados.

## Fuera de alcance

- Contenido de 020–024 (inicio del proveedor, cotizar, entregas, equipo, clientes).
- Filtros por estado y parámetros de servidor.
- Cambios de permisos, roles o datos.
- Rediseño de Business o de la landing.
