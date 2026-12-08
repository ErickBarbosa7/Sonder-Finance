# 066 · Landing y acceso en azul de marca

**Estado:** Aprobada (Erick, 2026-12-07) · **Apps:** Landing (librería `ui`) · **Depende de:** 029, 063, 064

## Objetivo
La landing y el modal de acceso usan una paleta verde (Alpine Sage) que no coincide con el azul de marca de Business y Suppliers. Que todo Sonder se vea igual al pasar de la landing a la app.

## Criterios de aceptación
**CA-1** Dado la landing o el modal de acceso, Entonces el color de acción es el azul de marca (`#2563eb`, hover `#1d4ed8`), el mismo `primary-600` de Business y Suppliers.
**CA-2** Dado los fondos, tarjetas, textos y bordes, Entonces usan neutros fríos de la familia slate, sin tintes verdes.
**CA-3** Dado los tokens `--as-*`, Entonces cambian en `:root` y en `html.dark` de `sonder.css`; ningún componente usa colores fijos nuevos.
**CA-4** Dado el texto sobre el color de acción y el texto secundario sobre el fondo, Entonces cumplen contraste WCAG 2.2 AA (≥ 4.5:1).

## Reglas de negocio
- RN-1 Solo cambian valores de tokens; no cambia estructura ni textos.

## Fuera de alcance
- Modo oscuro propio de la landing.
- Cambios en Business, Suppliers o Mobile.

## Agregado: navegación del menú
**CA-5** Dado el menú "Para empresas" o "Para proveedores", Cuando lo toco, Entonces la página se desplaza suave hasta centrar la tarjeta y esa tarjeta se ilumina con el borde azul y una animación corta. Tocar la otra opción mueve el resalte a la otra tarjeta. Con "reducir movimiento" activado no hay animación, solo el resalte.
