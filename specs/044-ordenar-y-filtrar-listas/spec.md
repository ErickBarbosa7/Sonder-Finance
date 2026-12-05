# 044 · Ordenar y filtrar listas

**Estado:** Aprobada · **Apps:** business, suppliers, ui · **Depende de:** 026

## Objetivo
Cuando una lista crece (solicitudes, órdenes, proveedores, cotizaciones, clientes), encontrar un registro cuesta. Dar a cada lista un control común para ordenar y filtrar por fecha, sin cambiar de pantalla.

## Historias de usuario
- Como comprador, quiero ordenar solicitudes y órdenes por fecha o por nombre, para encontrar la que busco.
- Como comprador, quiero filtrar por rango de fechas, para revisar lo del mes.
- Como proveedor, quiero lo mismo en solicitudes de cotización, órdenes y clientes.

## Criterios de aceptación
**CA-1** Dado una lista con barra `sd-list-toolbar`, cuando abro "Ordenar", entonces veo las opciones de esa lista (ej. Más recientes, Más antiguas, Nombre A–Z, Nombre Z–A, Monto mayor/menor donde aplique) y la lista se reordena al elegir.
**CA-2** Dado una lista con fecha, cuando elijo un rango (Hoy, Últimos 7 días, Últimos 30 días, Este mes, Personalizado), entonces solo veo registros dentro del rango y el contador se actualiza.
**CA-3** Dado filtros activos, entonces se ve un chip por filtro con botón para quitarlo y un "Limpiar filtros".
**CA-4** Dado orden y filtros elegidos, cuando recargo o vuelvo a la lista, entonces se conservan (en la URL como query params).
**CA-5** Dado filtros sin resultados, entonces veo estado vacío "Sin resultados con estos filtros" y botón "Limpiar filtros".
**CA-6** Los controles son accesibles con teclado y lector de pantalla, y caben en 390 px.

## Reglas de negocio
- RN-1 Orden por defecto: Más recientes.
- RN-2 Listas paginadas en backend ordenan y filtran en el API (`sort`, `from`, `to`), siempre filtradas por `company_id`. Listas cargadas completas lo hacen en el cliente.
- RN-3 Orden por nombre usa collation de español (acentos y ñ correctos).

## UX
- Botón "Ordenar" (menú) y botón "Fecha" (menú con rangos y selector personalizado) dentro de `[toolbarFilters]`, junto a los filtros por estado existentes.
- Listas: Business (solicitudes, órdenes, proveedores, usuarios, departamentos) y Suppliers (solicitudes, órdenes, clientes).

## Fuera de alcance
- Filtros guardados con nombre.
- Exportar resultados.
- App móvil (spec aparte si se pide).

## Preguntas abiertas
- Móvil: fuera de alcance (decidido).
- Filtro extra: categoría en "Mis proveedores".
