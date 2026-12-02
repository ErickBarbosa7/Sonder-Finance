# 032 · Landing más simple

**Estado:** Aprobada · **Apps:** Landing · **Depende de:** 018, 025, 029

## Objetivo
Que la página de inicio se entienda en menos de 10 segundos y no abrume: menos secciones, menos texto y menos datos, con el comparador de cotizaciones como pieza central.

## Historias de usuario
- Como persona que llega por primera vez, quiero entender qué hace Sonder y cómo empezar sin leer mucho, para decidir rápido.
- Como equipo, queremos una landing corta que muestre el comparador (el corazón del producto) y lleve a crear cuenta.

## Criterios de aceptación
**CA-1** Dado el inicio, cuando se carga, entonces se ven solo estas secciones: encabezado, hero con vista previa del comparador, "Cómo funciona" y "Preguntas", más el pie.
**CA-2** Dado el hero, cuando se lee, entonces tiene un titular, una frase de apoyo y dos acciones (Crear cuenta, Entrar). Nada más compite con ellas.
**CA-3** Dado la vista previa del comparador, cuando se muestra, entonces enseña solo 3 cotizaciones (proveedor, total, días de entrega) y marca la mejor. Sin tarjetas de métricas ni textos de análisis.
**CA-4** Dado "Cómo funciona", cuando se lee, entonces son 3 pasos de una línea cada uno (Pedir y autorizar · Pedir precios y comparar · Recibir).
**CA-5** Dado "Preguntas", cuando se abre, entonces hay 3 preguntas: costo para proveedores, si los proveedores necesitan cuenta, y si otras empresas ven mis datos.
**CA-6** Dado el menú, cuando se lee, entonces tiene 2 enlaces (Cómo funciona, Preguntas) y el botón Iniciar sesión con las dos opciones actuales.
**CA-7** Dado 390 px y 1440 px, en claro y oscuro, cuando se ve la página, entonces no hay desbordes y el hero cabe sin desplazarse en 1440 px de alto estándar.
**CA-8** Los accesos al modal (Entrar y Crear cuenta, empresa y proveedor) siguen funcionando igual (spec 029).

## Reglas de negocio
- RN-1 Máximo 4 bloques de contenido en el inicio.
- RN-2 Cada bloque con un solo mensaje; texto de apoyo de 1 frase (máx. 140 caracteres).
- RN-3 Interfaz en español (México). Sin cifras inventadas; la vista previa se marca como ejemplo.

## UX
- Quitar: tarjetas de métricas del comparador, bloque "La respuesta en una frase / Diferencias de un vistazo / Sonder no elige por ti", sección "Para quién es" y 3 de las 6 preguntas.
- Conservar la identidad visual Alpine Sage y los estados de foco y contraste actuales.
- El enlace del menú "Proveedores" se retira; la información de proveedores vive en la pregunta de costo y cuenta.

## Fuera de alcance
- Rediseño de colores o tipografía.
- Cambios en el modal de acceso y en los formularios de registro.
- Nuevas páginas.

## Preguntas abiertas
- Resuelta: no se conserva "Para quién es".
