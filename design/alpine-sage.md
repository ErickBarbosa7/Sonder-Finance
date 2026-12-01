# Reglas de Diseño Visual y UX — Sistema Sonder (Prompt Replicable)

Usa este documento como bloque de instrucciones en tus prompts para replicar exactamente la estética, tokens visuales, arquitectura de componentes y reglas de interacción de la interfaz de **Sonder**.

---

## 1. Identidad Estética y Paleta de Color (60-30-10)
Estética **Mineral Alpino y Salvia** (*Cold Alpine Mineral & Pine Sage*): limpia, editorial, sobria, sin gradientes neón ni colores saturados artificiales.

- **Distribución 60-30-10**:
  - **60% Lienzo neutro dominante** (`--bg`).
  - **30% Superficies estructurales** (`--surface`, `--surface-elevated`, `--card-solid`) y bordes sutiles (`1px`).
  - **10% Acento de alta intención** (`--accent`) reservado estrictamente para CTAs primarios, estados activos y ganador en comparativas.

### Tokens CSS exactos
```css
:root {
  /* Modo Claro (por defecto) */
  --bg: #f3f6f4;
  --surface: #e8eeea;
  --surface-elevated: #dde5e0;
  --card-solid: #fafcfb;
  --text-primary: #111614;
  --text-secondary: #48544e;
  --border: rgba(17, 22, 20, 0.12);
  --border-strong: rgba(17, 22, 20, 0.24);
  --accent: #3d5740;
  --accent-hover: #314734;
  --accent-soft: rgba(61, 87, 64, 0.11);
  --accent-text: #f3f6f4;
  --glass-bg: rgba(243, 246, 244, 0.82);
  --glass-border: rgba(17, 22, 20, 0.14);
  --shadow-tinted: 0 24px 64px rgba(17, 22, 20, 0.12);
}

:root[data-theme='dark'] {
  /* Modo Oscuro (Basalto y Salvia — sin #000000 ni #ffffff puros) */
  --bg: #0c100e;
  --surface: #141a17;
  --surface-elevated: #1b221e;
  --card-solid: #161d19;
  --text-primary: #eff3f1;
  --text-secondary: #98a49e;
  --border: rgba(239, 243, 241, 0.12);
  --border-strong: rgba(239, 243, 241, 0.24);
  --accent: #48634b;
  --accent-hover: #56765a;
  --accent-soft: rgba(82, 122, 90, 0.22);
  --accent-text: #f4f6f5;
  --glass-bg: rgba(18, 24, 21, 0.78);
  --glass-border: rgba(239, 243, 241, 0.16);
  --shadow-tinted: 0 24px 64px rgba(5, 8, 7, 0.56);
}
```

---

## 2. Tipografía y Jerarquía Numérica
- **Regla 2 fuentes (Sans + Monospace)**:
  - **Display y cuerpo**: `DM Sans` (pesos `400`, `500`, `700`). Prohibido usar `Inter`, `Roboto` o `Geist` por defecto.
  - **Datos, montos MXN, métricas y tablas**: `DM Mono` con `font-variant-numeric: tabular-nums` obligatorio para alineación vertical perfecta.
- **Escala tipográfica**:
  - Hero H1: `clamp(3rem, 5.5vw, 5.1rem)`, `font-weight: 700`, `letter-spacing: -0.04em`, `line-height: 0.99`.
  - Títulos de sección: `clamp(2.35rem, 4.4vw, 3.8rem)`, `letter-spacing: -0.035em`, `line-height: 1.05`.
  - Cuerpo base: `17.5px`, `line-height: 1.55`, medida máxima `42ch–44ch`.
  - Aplicar `text-wrap: balance` en todos los títulos principales para evitar palabras huérfanas al final.

---

## 3. Geometría, Radios y Espaciado
- **Consistencia de radios**:
  - Tarjetas y contenedores: `--radius-card: 12px`
  - Botones, selectores segmentados y controles pill: `--radius-pill: 999px`
  - Regla de radios anidados: `r_interno = r_externo - padding`.
- **Contenedor principal**: `max-width: 1360px`, `padding-inline: clamp(20px, 4vw, 48px)`.
- **Elevación única**: máximo 1 nivel de profundidad por pantalla. Usar bordes sutiles (`1px solid var(--border)`) o superficie contrastada en lugar de anidar tarjetas dentro de tarjetas.
- **Botones**: `padding: 16px 28px`, `white-space: nowrap`, `flex-shrink: 0` (nunca texto en dos líneas).

---

## 4. Contrato de Barra Superior (`<header>`)
Barra fija de `64px` de alto con fondo translúcido (`backdrop-filter: blur(18px)`), dividida en **exactamente 3 zonas**:
1. **Marca**: logotipo geométrico + wordmark en una sola línea (`Sonder`), sin subtítulos ni badges pegados.
2. **Navegación**: máximo 4–5 enlaces de 1–2 palabras en una sola línea (`whitespace-nowrap`).
3. **Acciones**: interruptor de tema claro/oscuro + botón de bandeja/acción principal.

---

## 5. Arquitectura de Secciones (Flujo Narrativo)
1. **Hero asimétrico (`1fr / 1.05fr`, `100dvh`)**:
   - Fondo animado sutil en WebGL2 (curvas topográficas con brillo suave que sigue al cursor).
   - Izquierda: H1 directo, propuesta de valor en 2 líneas, 1 CTA primario + 1 CTA fantasma.
   - Derecha: Artefacto interactivo con inclinación 3D al mover el puntero (*spring physics*) + sombra proyectada + barra flotante inferior de criterios.
2. **Showcase fijo con Scroll (`GSAP ScrollTrigger` pin + `clip-path`)**:
   - 4 etapas a pantalla completa con transición horizontal (`inset(0 0 0 100%)` → `0%`).
   - Gradiente inferior oscuro (`rgba(10, 14, 12, 0.84)`) para asegurar contraste ≥ 4.5:1 sobre fotografía editorial, sin encerrar el texto en cajas.
   - Indicador inferior de puntos clicables sincronizado con el scroll.
3. **Comparador interactivo Split-Screen (`1.35fr / 1fr`)**:
   - Contenedor arrastrable con puntero y flechas de teclado (`role="slider"`) + control segmentado para alternar instantáneamente entre estado desordenado (flujo manual) y estado optimizado (matriz homologada).
   - Debajo del texto explicativo: 2 métricas clave en `DM Mono` con separador superior de `1px`.
4. **Bento asimétrico de 3 bloques (12 columnas)**:
   - Tile principal vertical (`7 cols × 2 filas`) + 2 tiles secundarios (`5 cols × 1 fila`).
   - El tercer bloque usa un `canvas` ligero con geometría wireframe animada en los colores del tema.
5. **Configurador interactivo + Bandeja lateral (*Drawer*)**:
   - Previsualización viva a la izquierda sobre un plinto sutil; controles de selección y tabla de especificaciones con líneas divisorias a la derecha.
   - Drawer deslizable desde la derecha (`cubic-bezier(0.32, 0.72, 0, 1)`) con respaldo para estado vacío, ajuste de cantidades y confirmación sin `window.alert`.

---

## 6. Movimiento y Latencia
- **Curvas de animación**:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`
- **Scroll suave**: `Lenis` sincronizado con `GSAP ScrollTrigger`.
- **Propiedades compositor-only**: animar únicamente `transform`, `opacity`, `filter` o `clip-path` (nunca `width`, `height`, `top` o `margin`).
- **Micro-interacciones**: respuesta ≤ 200 ms; botones con `transform: scale(0.97)` en `:active`.
- **Accesibilidad**: respetar `@media (prefers-reduced-motion: reduce)` desactivando animaciones y scroll suave, y mantener `:focus-visible` visible en todos los controles.

---

## 7. Prohibiciones Estrictas (Anti-Slop)
- **Cero etiquetas tipo píldora para metadatos estáticos**: fechas, categorías o estatus se muestran como texto limpio separado por `·` o `/`. Los pills se reservan solo para botones/filtros interactivos.
- **Cero prefijos técnicos falsos**: prohibido usar `// 01_SISTEMA`, `>_`, etiquetas de versión falsas (`v4.8-CORE`) o barras de telemetría simuladas en el footer.
- **Cero puntos de estatus decorativos**: no poner círculos verdes con `animate-pulse` junto a títulos o marcas.
- **Cero barras laterales gruesas**: prohibido usar `border-l-4` como acento en tarjetas o citas.
- **Cero marcas de agua fantasma**: sin texto gigante de baja opacidad detrás de los encabezados.
- **Cero datos o estados por color únicamente**: acompañar siempre los estados críticos o seleccionados con texto explícito.
- **Cero dependencias externas frágiles en imágenes**: usar assets locales generados o fallbacks estilizados con `referrerPolicy="no-referrer"` y `alt` descriptivo.

---

## 8. Plantilla de Prompt lista para copiar

```text
Diseña e implementa la interfaz en React + TypeScript siguiendo estrictamente estas reglas:
1. Paleta Cold Alpine Mineral & Pine Sage: modo claro (#f3f6f4 fondo, #e8eeea superficie, #111614 texto, #3d5740 acento) y modo oscuro (#0c100e fondo, #141a17 superficie, #eff3f1 texto, #48634b acento), con toggle claro/oscuro.
2. Tipografía: DM Sans (400, 500, 700) para UI y DM Mono con tabular-nums para todos los montos, porcentajes y tablas. Aplica text-wrap: balance en encabezados.
3. Geometría: tarjetas con border-radius 12px y bordes 1px sutiles (sin tarjetas anidadas); botones y segmented controls en pill (999px) siempre en una sola línea (whitespace-nowrap).
4. Header fijo de 64px con glassmorphism y 3 zonas exactas: marca simple a la izquierda, 4 links cortos al centro y acciones a la derecha.
5. Animaciones solo con transform/opacity/clip-path, easing cubic-bezier(0.23, 1, 0.32, 1), soporte para prefers-reduced-motion y focus-visible accesible.
6. Prohibido: badges pill en metadatos estáticos, prefijos tipo "//", puntos decorativos pulsantes, bordes izquierdos gruesos (border-l-4), textos fantasma de fondo o colores neón.
7. Idioma de la interfaz en español (México); código, tipos y variables en inglés.
```
