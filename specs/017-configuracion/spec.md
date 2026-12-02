# 017 · Configuración y accesibilidad

**Estado:** Aprobada (pedida por Erick el 2026-11-30) · **Apps:** Business, Suppliers · **Depende de:** 014

## Objetivo
Que cada persona ajuste Sonder a su gusto y necesidad visual: tema claro u oscuro, tamaño de letra, en una pantalla de Configuración fácil de encontrar.

## Criterios de aceptación
**CA-1** Dado el menú de usuario, Entonces hay "Configuración" que abre `/configuracion` en Business y en Suppliers.
**CA-2** Tema: Claro, Oscuro o "Igual que mi sistema". El cambio se aplica al instante en toda la app, incluidos dropdowns, ventanas, ayudas y campos de fecha; el texto mantiene contraste AA.
**CA-3** Tamaño de letra: Normal, Grande y Muy grande (100%, 112.5% y 125%). Todo el texto y los espacios crecen en proporción, sin cortar contenido.
**CA-4** (retirado) La opción "Reducir animaciones" se quitó de Configuración. Se sigue respetando la preferencia del sistema (`prefers-reduced-motion`).
**CA-5** Las preferencias se recuerdan en el dispositivo y se aplican antes de pintar la pantalla, sin parpadeo de tema.
**CA-6** La pantalla muestra una vista previa en vivo y un botón "Restablecer valores".
**CA-7** Desde Configuración también se puede "Volver a ver las ayudas" (014) y ver la cuenta: nombre, correo, empresa y rol.

## Fuera de alcance
- Guardar preferencias en el servidor (se guardan por dispositivo).
- Idiomas distintos al español.
- Preferencias de notificaciones por correo.
