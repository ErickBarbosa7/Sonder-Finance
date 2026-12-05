# 043 · Formulario de proveedor: diseño y distribución

**Estado:** Hecha · **Apps:** Business · **Depende de:** 010, 016, 031

## Objetivo
Que dar de alta o editar un proveedor se entienda de un vistazo: primero cómo trabajará con Sonder, luego los datos agrupados por tema, sin una columna larga de campos sueltos.

## Contexto
Hoy el formulario (`onboard-supplier-modal.ts`) es una sola lista: nombre, razón social, RFC, una casilla «Sin acceso a Sonder» a media pantalla (que cambia qué campos son obligatorios), contacto y categorías. La casilla queda escondida entre los datos y cambia el formulario sin que se note.

## Historias de usuario
- Como comprador, quiero elegir primero si el proveedor usará Sonder, para saber qué datos me van a pedir.
- Como comprador, quiero ver los datos agrupados (empresa, contacto, categorías), para llenar el formulario sin perderme.

## Criterios de aceptación
**CA-1** Dado que abro «Agregar proveedor», cuando se muestra el formulario, entonces arriba aparece una elección de dos opciones: «Con acceso a Sonder» (preseleccionada; «Creamos su cuenta y le enviamos un correo para que ponga su contraseña») y «Sin acceso» («Solo lo registras; tú capturas sus cotizaciones»), cada una con una línea de explicación.
**CA-2** Dado el formulario, cuando se muestra, entonces los campos están en tres secciones con título: «Empresa» (nombre comercial y razón social lado a lado, RFC y ciudad lado a lado), «Contacto» (nombre, correo y teléfono) y «Categorías».
**CA-3** Dado que elijo «Sin acceso», cuando cambia la opción, entonces en la sección «Contacto» nombre y correo pierden el asterisco y aparece «Opcional» junto a la etiqueta; el botón dice «Crear proveedor» en ambos casos.
**CA-4** Dado que edito un proveedor, cuando se abre el formulario, entonces no aparece la elección de acceso y se conservan las secciones.
**CA-5** Dada una pantalla de 640 px o menos, cuando se muestra el formulario, entonces los campos van en una columna y las dos opciones de acceso una debajo de otra.
**CA-6** Dado un error de validación, cuando se intenta guardar, entonces se enfoca el primer campo con error (las reglas y mensajes de 031 no cambian).

**CA-7** Dado el formulario de alta, cuando se muestra, entonces el texto habla de crear (título «Nuevo proveedor», botón «Crear proveedor») y no de «invitar»; la descripción dice que se crea su cuenta y recibe un correo para entrar.

## Reglas de negocio
- RN-1 No cambian los campos, validaciones ni la API; solo diseño y orden.
- RN-2 Estilo sobrio (spec 042): sin degradados, sin íconos decorativos en recuadro, títulos de sección en texto normal.

## UX
- Modal más ancho (`max-w-2xl`) para permitir dos columnas.
- Elección de acceso: dos tarjetas tipo radio con borde fino; la elegida con borde `primary-600`.
- Títulos de sección: `text-sm font-semibold text-navy-900`, separados por una línea `border-slate-200`.

## Fuera de alcance
- Nuevos campos (dirección, sitio web, condiciones de pago).
- Cambios a la API o al portal del proveedor.

## Preguntas abiertas
- Ninguna.
