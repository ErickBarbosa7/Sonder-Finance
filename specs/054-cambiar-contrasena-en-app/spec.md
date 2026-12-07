# 054 · Crear la contraseña desde la app móvil

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** Mobile, API, Landing · **Depende de:** 047

## Objetivo
Quien recibe una contraseña temporal del admin (047) debe poder crear la suya desde la app móvil, sin obligarlo a pasar por la web. El cambio sigue siendo obligatorio: el admin no debe conocer la contraseña definitiva de nadie.

## Problema
Hoy el inicio de sesión móvil con contraseña temporal responde 403 "Primero crea tu contraseña entrando a Sonder desde la web." (047 · CA-12) y la landing manda a los solicitantes a Business primero. Un solicitante que solo usa la app no debería necesitar la web.

## Criterios de aceptación
**CA-1** Dado una cuenta con contraseña temporal, cuando inicia sesión en la app móvil, entonces la API responde 200 con el token (ya no 403).
**CA-2** Dado una sesión móvil con `must_change_password`, cuando se abre la app, entonces muestra "Crea tu contraseña" y no deja ir a ninguna otra pantalla hasta cambiarla.
**CA-3** Dado el formulario, cuando se envía con la contraseña temporal, una nueva (mínimo 8, con letras y números) y su confirmación iguales, entonces se llama a `POST /auth/change-password` y la app entra al inicio.
**CA-4** Dado el formulario, cuando la contraseña nueva no cumple la política, no coincide con la confirmación o es igual a la temporal, entonces se muestra el error junto al campo y no se envía (o se muestra el error de la API).
**CA-5** Dado la pantalla "Crea tu contraseña", cuando se pulsa "Cerrar sesión", entonces se cierra la sesión y vuelve al acceso.
**CA-6** Dado una sesión con `must_change_password`, cuando se intenta cualquier ruta de empresa, entonces la API sigue respondiendo 403 "Crea tu contraseña para continuar." (047 · CA-11).
**CA-7** Dado un solicitante (solo `requester`) con contraseña temporal, cuando inicia sesión en la landing, entonces va a la app móvil como cualquier solicitante (ya no pasa primero por Business).
**CA-8** Dado cualquier otro rol con contraseña temporal, cuando inicia sesión en la landing, entonces sigue entrando a Business a crear su contraseña (047 · CA-3).

## Reglas de negocio
- RN-1 El cambio de contraseña es obligatorio antes de usar la app (047 · RN-3).
- RN-2 Misma política de contraseña que el registro (031); los mensajes salen de la API.
- RN-3 Al cambiar la contraseña se cierran las demás sesiones de esa persona (comportamiento actual de `change-password`).
- RN-4 Esto reemplaza 047 · CA-12 (bloqueo móvil y paso previo por Business para solicitantes).

## UX
- Pantalla "Crea tu contraseña": texto "Tu administrador te dio una contraseña temporal. Crea la tuya para continuar."; campos contraseña temporal, nueva y confirmar, con botón de mostrar/ocultar; botón "Guardar contraseña"; enlace "Cerrar sesión".
- Errores bajo cada campo; botón con estado de carga.

## Fuera de alcance
- Cambiar la contraseña después desde Perfil (puede ser otra spec).
