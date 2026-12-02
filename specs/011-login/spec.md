# 011 · Pantallas de acceso

**Estado:** Aprobada (pedida por Erick el 2026-11-30) · **Apps:** Business, Suppliers · **Depende de:** 001

> **Actualizado por la spec 029:** el acceso (entrar, crear cuenta y recuperar contraseña) ahora vive en un solo modal de la landing. Las pantallas propias de Business y Suppliers desaparecen; sus rutas redirigen a la landing.

> El acceso único de la landing y el registro de empresa siguen además la dirección visual de `specs/020-rediseno-acceso-landing`.

## Objetivo
Alinear login, registro y recuperación de contraseña con el lenguaje visual claro del resto de Sonder, sin eslóganes: la palabra "Sonder" en grande y una sola frase descriptiva. Sonder sirve a cualquier empresa, no a un giro en particular.

## Criterios de aceptación
**CA-1** Dado una pantalla de acceso en escritorio, Entonces a la izquierda hay un panel de color (degradado `navy-900` → `primary-700` con retícula sutil) con una etiqueta de app ("Empresas" o "Proveedores"), "Sonder" en tamaño grande y una frase; a la derecha, el formulario en una tarjeta blanca sobre `slate-50`.
**CA-6** Todo elemento clicable (botones, enlaces, casillas, selects, etiquetas de opción) muestra cursor de mano; los deshabilitados muestran `not-allowed`.
**CA-2** Las frases son: Business "Solicitudes, cotizaciones y órdenes de compra en un solo lugar."; Suppliers "Cotizaciones y órdenes de compra de tus clientes en un solo lugar." No hay titulares de marketing ni pie con eslogan.
**CA-3** Dado una pantalla menor a 1024 px, Entonces el panel se oculta y "Sonder" + la frase se muestran arriba del formulario.
**CA-4** Login, registro de proveedor, recuperar y restablecer contraseña usan el mismo layout.
**CA-5** Ejemplos y placeholders de la interfaz no asumen un giro (nada de "obra", "cemento", "colado").

## Fuera de alcance
- Ilustraciones, fotos o animaciones.
