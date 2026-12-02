# 030 · Categorías propias

**Estado:** Aprobada (propuesta aprobada por Erick) · **Apps:** Suppliers, Business, Landing, API · **Depende de:** 004, 028, 029 · **Entregable:** 2 (Sonder Proveedores)

## Objetivo
Hoy las categorías son 12 fijas. Si lo que vende un proveedor o compra una empresa no está en la lista, no se puede poner. Que cualquiera pueda escribir su propia categoría en cualquier lugar donde hoy se elige una.

## Criterios de aceptación
**CA-1** Dado cualquier selector de categorías (registro de proveedor en el modal, perfil del proveedor, alta de proveedor por la empresa y "¿Qué compras?" de Mi empresa), Entonces junto a las categorías hay "+ Otra categoría": abre un campo corto y al agregarla aparece como un chip más, marcado, que se puede quitar.
**CA-2** Dado una categoría propia, Entonces tiene entre 2 y 40 caracteres y solo letras, números, espacios y `. , & / -`. Se limpian los espacios sobrantes; si coincide con una de la lista (por nombre o valor) se usa la de la lista, y no se admiten repetidas sin distinguir mayúsculas.
**CA-3** Dado el tope de categorías por proveedor (6), Entonces las propias cuentan dentro de ese tope y el campo avisa cuando se alcanzó.
**CA-4** Dado una categoría propia, Entonces se muestra tal cual se escribió en perfiles, tarjetas y directorios.
**CA-5** Dado la búsqueda por texto de los directorios (empresas buscando proveedores y proveedores buscando empresas), Entonces también encuentra por categoría propia. Los filtros por categoría de la lista no cambian.
**CA-6** Dado la API, Entonces rechaza categorías vacías, demasiado largas, con símbolos no permitidos o que no sean texto, con un mensaje claro. Cada CA tiene al menos una prueba.

## Reglas de negocio
- RN-1 Las categorías propias no crean filtros nuevos solas: así no se llena la lista de variantes ("Uniformes", "uniformes", "Uniforme"). Si una se repite mucho, se promueve a la lista.
- RN-2 No cambia el modelo de datos: se guardan en el mismo arreglo de categorías, como texto.

## Fuera de alcance
- Sugerencias automáticas o fusión de categorías parecidas.
- Filtros por categoría propia.
