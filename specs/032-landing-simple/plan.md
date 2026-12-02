# Plan · 032 Landing más simple

## Enfoque
Solo `apps/web/projects/landing/src/app/home.ts` y `home.spec.ts`. Se borra contenido; no se agregan dependencias ni rutas.

## Cambios
- Menú: dejar "Cómo funciona" y "Preguntas".
- Hero: conservar titular, frase y dos botones. Quitar texto secundario.
- Vista previa del comparador: tabla de 3 filas (proveedor, total, días) con la mejor marcada y la etiqueta "Ejemplo". Eliminar métricas (`stats`), insights y la constante `ESTIMATED` si queda sin uso.
- "Cómo funciona": reducir `STEPS` de 5 a 3 pasos.
- Eliminar la sección "Para quién es" y su ancla `#proveedores`.
- `FAQS`: dejar 3 preguntas.
- Ajustar el espaciado vertical para que el hero y el comparador quepan a 1440 px.

## Pruebas
- `home.spec.ts`: secciones presentes y ausentes (CA-1), 3 cotizaciones y mejor marcada (CA-3), 3 pasos (CA-4), 3 preguntas (CA-5), enlaces del menú (CA-6) y que los botones abren el modal (CA-8).
- Revisión manual a 390 px y 1440 px, claro y oscuro (CA-7).

## Riesgos
- `home.spec.ts` actual valida textos de secciones que se borran; se actualiza en la misma tarea.
