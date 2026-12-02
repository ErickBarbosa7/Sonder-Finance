# 025 · Rediseño editorial de landing y acceso

**Estado:** Aprobada (Erick aprobó el plan el 2026-12-01 con “hagamoslo”) · **Apps:** Landing · **Depende de:** 011, 018, 019

> **Actualizado por la spec 029:** el acceso (entrar, crear cuenta y recuperar contraseña) ahora vive en un solo modal de la landing. CA-6 y CA-7 (login y registro como páginas) se reemplazan por el modal; el resto sigue igual.

## Objetivo

Quitar el aspecto de plantilla genérica de `/`, `/iniciar-sesion` y `/crear-cuenta`. Sustituir orbes difuminados, tarjetas rotadas, sombras grandes y copys de marketing por un lenguaje editorial de producto: jerarquía tipográfica, reglas finas, datos del comparador y frases concretas.

## Historias de usuario

- Como dueño de empresa, quiero ver cómo funciona una compra con datos reales, para entender Sonder sin eslóganes.
- Como proveedor, quiero encontrar el acceso y el registro sin decoración que distraiga.
- Como usuario con cuenta, quiero entrar desde la landing en un clic y llegar a mi app.

## Criterios de aceptación

**CA-1** Dado `/` en escritorio, Entonces el hero muestra un titular concreto sobre pedir, autorizar y comparar; una sola maqueta del comparador; y dos acciones: “Soy empresa” y “Soy proveedor”. No hay “Sonder” gigante, `blur-3xl`, tarjeta rotada ni `shadow-2xl`.

**CA-2** Dado el hero, Entonces la maqueta se deriva de una única fuente de datos con tres proveedores, total con IVA, diferencia contra el mejor y días de entrega. El veredicto, las barras y la línea de estimado usan los mismos montos. No aparece una segunda maqueta con otros datos.

**CA-3** Dado `/`, Entonces “Cómo funciona” es una lista numerada de cinco pasos con responsable, no una cuadrícula de cinco tarjetas con pastillas de icono.

**CA-4** Dado `/`, Entonces “Para empresas” y “Para proveedores” usan dos columnas con lista, regla de 1 px y un botón principal. No usan iconos en cajas de color.

**CA-5** Dado `/`, Entonces la barra superior ofrece “Iniciar sesión” con dos opciones: “Empresas” y “Proveedores”. Ambas abren un modal de inicio de sesión en la misma página con el formulario preconfigurado para el tipo de cuenta. Tras autenticación exitosa el navegador redirige a la app correspondiente. La ruta `/iniciar-sesion` sigue existiendo como destino de redirects de Business y Suppliers.

**CA-6** Dado `/iniciar-sesion`, Entonces el panel izquierdo muestra etiqueta de app, “Sonder” a 48–56 px y la frase de spec 011. El panel lleva retícula sutil de 1 px; no lleva orbes, degradado visible, tarjeta rotada ni “Qué bueno verte.”. El formulario va en tarjeta blanca sobre `slate-50`.

**CA-7** Dado `/crear-cuenta`, Entonces usa el mismo panel de acceso, conserva los dos pasos, la barra de progreso, la fuerza de contraseña y la validación en línea de spec 019. No usa tarjetas rotadas ni orbes.

**CA-8** Dado cualquier pantalla rediseñada, Entonces funciona a 390 px y 1440 px, respeta `prefers-color-scheme: dark`, cumple WCAG 2.2 AA y mantiene el flujo `/entrar#token=…` sin cambios. Cada CA tiene al menos una prueba.

## Reglas de negocio

- No cambian endpoints, contraseñas, roles ni el handoff de sesión.
- No se añaden librerías ni imágenes externas.
- Los tokens de `ui/src/lib/styles/sonder.css` siguen siendo la fuente de color, tipografía y radios.

## UX

- Paleta Alpine Sage (Mineral Alpino y Pine Sage), definida en `ui/src/lib/styles/sonder.css`: fondo `--bg`, superficies `--surface`/`--card-solid`, acento `--accent` solo para CTA, estado activo y ganador. Reparto 60-30-10. Detalle en `design/alpine-sage.md`.
- Reglas de 1 px con `--border`. Radios 8–12 px. Sombras solo en menús flotantes.
- DM Sans para texto y DM Mono para montos y folios. Escala 14/16/20/28/40. Números `tabular-nums` en montos.
- Modo oscuro (Basalto y Salvia): los tokens Alpine Sage se restauran en el bloque `html.dark` de `sonder.css`, no en `styles.css` de cada app.
- La maqueta del comparador imita la franja de KPIs, el veredicto y las barras de `comparison-page.ts`.
- “Qué bueno verte.”, “Compara cotizaciones sin hacer cuentas” y frases similares quedan fuera.

## Fuera de alcance

- Rediseñar `sd-auth-layout` de Business y Suppliers.
- Capturas PNG reales del producto. La maqueta es HTML/CSS fiel.
- Cambiar la API, despliegue o analítica.

## Preguntas abiertas

- Ninguna.
