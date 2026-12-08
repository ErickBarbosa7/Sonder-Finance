# 068 · Elegir proveedores al solicitar cotizaciones (escala)

**Estado:** Aprobada · **Apps:** business · **Depende de:** 004 (cotizaciones), 008 (proveedores)

## Objetivo
El modal "Solicitar cotizaciones" lista los proveedores activos uno debajo de otro, sin búsqueda ni filtros. Con 3 proveedores funciona; con 30 o 100 se vuelve una lista larga donde cuesta encontrar a quién invitar. Además, el texto de ayuda de la fecha se pega a la etiqueta del siguiente campo. Se rediseña para que elegir proveedores sea rápido con cualquier cantidad.

## Historias de usuario
- Como comprador con muchos proveedores, quiero buscar y filtrar por categoría, para invitar solo a los que venden lo que necesito.
- Como comprador, quiero ver de un vistazo a quiénes ya elegí, para no invitar de más ni de menos.

## Criterios de aceptación
**CA-1** Dado que tengo proveedores activos, cuando abro el modal, entonces veo un buscador por nombre, ciudad o categoría. La lista se filtra al escribir, sin distinguir mayúsculas ni acentos.

**CA-2** Dado que mis proveedores tienen categorías, cuando abro el modal, entonces veo filtros por categoría (solo las que tienen mis proveedores activos, con su conteo). Al elegir una, la lista muestra solo esos proveedores.

**CA-3** Dado que hay un filtro o búsqueda activa, cuando pulso "Seleccionar visibles", entonces se marcan todos los proveedores que se ven. "Quitar selección" desmarca todos.

**CA-4** Dado que elegí proveedores, cuando los marco, entonces aparecen como chips arriba de la lista, cada uno con botón para quitarlo, aunque ya no estén visibles por el filtro.

**CA-5** Dado que la búsqueda no encuentra nada, cuando veo la lista, entonces aparece "Ningún proveedor coincide" con opción para limpiar filtros.

**CA-6** Dado que tengo menos de 3 seleccionados, cuando veo el contador, entonces dice cuántos llevo y recomienda 3 o más. Con 3 o más, el mensaje cambia a confirmación (sin advertencia).

**CA-7** Dado que tengo muchos proveedores, cuando bajo por la lista, entonces solo la lista hace scroll: el buscador, los filtros y los botones de enviar quedan visibles.

**CA-8** Dado el campo de fecha límite, cuando veo su ayuda, entonces hay separación clara con el siguiente campo.

**CA-9** Dado que uso teclado, cuando navego, entonces puedo buscar, cambiar filtros y marcar proveedores sin ratón, y el lector de pantalla anuncia cuántos resultados hay.

## Reglas de negocio
- RN-1: Solo se listan proveedores con vínculo activo (igual que hoy).
- RN-2: Los filtros solo cambian lo que se ve; la selección se conserva al cambiar filtros.
- RN-3: El texto "3 o más" usa una constante con nombre, no un número suelto.

## UX
- Modal más ancho (tamaño grande) para dar aire a la lista.
- Orden: buscador → filtros de categoría (chips con scroll horizontal si son muchos) → chips de seleccionados → lista con scroll propio → contador.
- Cada fila: casilla, nombre, categorías y ciudad.
- Fecha límite e indicaciones lado a lado en pantallas anchas.

## Fuera de alcance
- Sugerir proveedores según lo pedido (las solicitudes no tienen categoría).
- Paginación en el API: la lista de proveedores propios ya llega completa.
- Cambios en el API.
