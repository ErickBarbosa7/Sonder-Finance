# 014 · Ayuda en pantalla

**Estado:** Aprobada · **Apps:** Business, Suppliers · **Depende de:** 008, 013

## Objetivo
Que alguien que usa Sonder por primera vez entienda cada pantalla sin capacitación: qué es, qué hacer ahora y qué significan los términos de compras. Ayuda breve, en lenguaje sencillo, siempre a la mano y que no estorbe a quien ya sabe usarlo.

## Historias de usuario
- Como usuario nuevo, quiero que la pantalla me explique qué hago aquí, para no tener miedo de equivocarme.
- Como usuario, quiero entender una palabra (cotización, IVA, vigencia, adjudicar) sin salir de la pantalla.
- Como usuario con experiencia, quiero que la ayuda no aparezca cada vez.

## Criterios de aceptación
**CA-1** Dado una pantalla principal (Inicio, Solicitudes, Aprobaciones, Cotizaciones, Comparador, Órdenes, Recepciones, Proveedores; en Suppliers: Inicio, Solicitudes de cotización, Cotizar, Órdenes), Entonces el encabezado tiene un botón "¿Cómo funciona?" que abre un panel lateral con 3 a 5 pasos numerados en lenguaje sencillo y un "Qué hacer ahora".
**CA-2** El panel nunca se abre solo. Mientras no se haya visto, el botón "¿Cómo funciona?" muestra un punto azul de "nuevo"; al cerrar el panel el punto desaparece. Se recuerda por usuario. (Cambio pedido por Erick el 2026-11-30.)
**CA-3** Dado un término de compras en pantalla (cotización, solicitud de cotización, orden de compra, IVA, vigencia, condiciones de pago, adjudicar, estimado, recepción parcial), Entonces junto a él hay un ícono "?" que al pasar el mouse, enfocar con teclado o tocar muestra una explicación de una o dos frases.
**CA-4** Los textos de ayuda están en español sencillo, sin siglas sin explicar; "RFQ" no aparece en textos de la interfaz: se dice "solicitud de cotización" (los folios `RFQ-00001` se conservan como identificador).
**CA-5** Dado los estados vacíos, Entonces explican el siguiente paso con un botón ("Aún no hay cotizaciones. Cuando los proveedores respondan, aparecerán aquí para compararlas.").
**CA-6** La ayuda es accesible: el panel atrapa el foco y cierra con Esc, con clic fuera de él o con "Entendido"; el "?" es un botón con nombre accesible y su texto se lee con lector de pantalla.
**CA-7** En el menú de usuario hay "Volver a ver las ayudas", que reinicia CA-2.

## Reglas de negocio
- Contenido en un solo archivo por app (`help-content.ts`), fácil de editar sin tocar las pantallas.

## UX
- Tarjeta flotante a la derecha (no tour con flechas): encabezado con tono azul suave, pasos numerados unidos por una línea, recuadro ámbar "Qué hacer ahora" y botón "Entendido". Entra con una animación corta.
- "?" pequeño, gris, 16 px; popover blanco con borde, máx. 280 px.
- Tono: tú, frases cortas, una idea por frase. Ej. comparador: "1. Arriba ves cuál cotización es la más barata y cuál entrega más rápido. 2. Las barras te ayudan a comparar de un vistazo. 3. Revisa el pago y la vigencia. 4. Elige con el botón «Elegir». Sonder no elige por ti."

## Fuera de alcance
- Videos, chat de soporte, tours interactivos paso a paso sobre la interfaz.
- Ayuda en Mobile (spec posterior).

## Preguntas abiertas
- Ninguna.
