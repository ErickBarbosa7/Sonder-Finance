# 061 · El menú del perfil se cierra solo

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** Business, Suppliers (componente compartido `ui`) · **Depende de:** 003

## Objetivo
El menú de la tarjeta de usuario (empresa activa, Configuración, ayudas, Cerrar sesión) solo se cerraba volviendo a hacer clic en su botón. Debe cerrarse como cualquier menú: con un clic fuera o con Esc.

## Criterios de aceptación
**CA-1** Dado el menú, cuando se pulsa su botón, entonces se abre y se cierra.
**CA-2** Dado el menú abierto, cuando se hace clic fuera de él, entonces se cierra.
**CA-3** Dado el menú abierto, cuando se hace clic dentro (en su panel), entonces sigue abierto.
**CA-4** Dado el menú abierto, cuando se pulsa Esc, entonces se cierra y el foco vuelve a su botón.
**CA-5** Dado el menú cerrado, cuando se pulsa Esc, entonces no pasa nada.

## Reglas de negocio
- RN-1 Es un solo componente (`SdUserMenu`) para Business y Suppliers.
- RN-2 No cambia el API.
