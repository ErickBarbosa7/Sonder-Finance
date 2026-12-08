# 063 · Inicio de sesión claro para quien llega por primera vez

**Estado:** Aprobada (Erick, 2026-12-07) · **Apps:** Landing · **Depende de:** 029

## Objetivo
Quien abre el acceso por primera vez no sabe si debe elegir "empresa" o "proveedor", ni a dónde lo va a llevar el sistema. Que el modal deje claro que hay un solo acceso para todos, que muestre los dos caminos para crear cuenta y que diga a dónde entra cada cuenta.

Esta spec ajusta la UX de 029 (CA-1 y CA-7). El resto de 029 sigue igual.

## Historias de usuario
- Como persona nueva, quiero entender en un vistazo si ya puedo entrar o si primero debo crear una cuenta, y de qué tipo.
- Como usuario, quiero saber a qué panel me lleva el sistema al entrar.

## Criterios de aceptación
**CA-1** Dado el modal en "Entrar", Entonces es la vista principal sin pestañas: marca, título "Entra a tu cuenta", la frase "Un solo acceso para empresas y proveedores. Te llevamos a tu panel según tu cuenta." y el formulario. No pregunta el tipo de cuenta.
**CA-2** Dado el modal en "Entrar", Entonces debajo del formulario hay un bloque "¿Aún no tienes cuenta?" con dos tarjetas: "Soy una empresa" (Pide cotizaciones y compara proveedores) y "Soy un proveedor" (Recibe solicitudes y envía cotizaciones). Cada tarjeta abre "Crear cuenta" con ese tipo ya marcado.
**CA-3** Dado el modal en "Crear cuenta", Entonces no hay pestañas y hay un enlace "¿Ya tienes cuenta? Entra a tu cuenta" que vuelve a "Entrar". El selector de tipo de 029 · CA-2 sigue igual.
**CA-4** Dado un inicio de sesión correcto, Entonces antes de cambiar de sitio el botón dice a dónde entra: "Entrando a tu panel de empresa…", "Entrando a tu panel de proveedor…" o "Abriendo la app de Sonder…" (solicitante).
**CA-5** Dado un inicio de sesión rechazado por correo o contraseña, Entonces además del mensaje de la API aparece "¿Aún no tienes cuenta? Créala aquí", que abre "Crear cuenta". El mensaje no revela si el correo existe.
**CA-6** Dado el modal en cualquier paso, Entonces se ve bien a 390 px y 1440 px, en claro y oscuro, con los tokens del tema y WCAG 2.2 AA (tarjetas con foco visible y nombre accesible).

## Reglas de negocio
- RN-1 No cambian endpoints, rutas, traspaso de sesión ni reglas de 029.
- RN-2 No se indica si un correo está registrado (sin enumeración de cuentas).

## UX
- Simple: una columna, sin etiquetas decorativas. Tarjetas de crear cuenta en dos columnas desde `sm`, una en móvil.
- Textos en constantes de `access-state.ts`, nada en la plantilla salvo lo estructural.

## Fuera de alcance
- Aviso para personas invitadas por su empresa.
- Cambios en la API o en Business, Suppliers y Mobile.
