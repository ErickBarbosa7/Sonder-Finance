# 064 · Landing más bonita y atractiva

**Estado:** Aprobada (Erick, 2026-12-07) · **Apps:** Landing · **Depende de:** 029, 032

## Objetivo
La landing de 032 es corta, pero se ve genérica: etiqueta en mayúsculas, pasos numerados 01/02/03 y un menú de "Entrar como…" que ya no hace falta (063). Que se vea cuidada y diga en pocas palabras qué gana cada lado: la empresa compra mejor y el proveedor vende sin costo.

Esta spec reemplaza las secciones y textos de 032. Lo demás de 032 y 029 sigue igual.

## Historias de usuario
- Como persona que llega por primera vez, quiero saber en segundos qué hace Sonder y si es para mí (empresa o proveedor).

## Criterios de aceptación
**CA-1** Dado el inicio, Entonces hay solo: encabezado, hero con el comparador de ejemplo, "Para empresas / Para proveedores", preguntas frecuentes, un cierre con una acción y el pie.
**CA-2** Dado el hero, Entonces tiene el titular "Compara cotizaciones y compra mejor.", una frase y dos acciones: "Crear cuenta de empresa" y "Soy proveedor". Sin etiquetas en mayúsculas ni texturas decorativas.
**CA-3** Dado el comparador de ejemplo, Entonces muestra 3 cotizaciones con total y días, y marca la más barata y la de entrega más rápida.
**CA-4** Dado la página, Entonces no hay listas numeradas de pasos ni listas de beneficios.
**CA-5** Dado "Preguntas frecuentes", Entonces hay 3 preguntas plegables con información correcta según `docs/00-vision.md`.
**CA-6** Dado el encabezado, Entonces enlaza a "Para empresas", "Para proveedores" y "Preguntas", con un botón "Iniciar sesión" (sin elegir tipo, spec 063) y uno "Crear cuenta".
**CA-7** Dado cualquier acción de entrar o crear cuenta, Entonces abre el modal de 029 sin salir de la página, con el tipo correcto.
**CA-8** Dado 390 px y 1440 px, en claro y oscuro, Entonces se ve bien, usa solo tokens del tema y cumple WCAG 2.2 AA.

## Reglas de negocio
- RN-1 Los textos viven en `home-content.ts`, no en la plantilla.
- RN-2 Solo se promete lo que el MVP hace (`docs/00-vision.md`).

## Fuera de alcance
- Precios, testimonios, logos de clientes o cifras de uso.
- Cambios en el modal de acceso, Business, Suppliers o Mobile.
