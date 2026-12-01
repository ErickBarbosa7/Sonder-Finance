# 008 · Estilo del comparador de cotizaciones

**Estado:** Aprobada · **Apps:** Business · **Depende de:** 005

## Objetivo
Llevar el comparador de cotizaciones (`/cotizaciones/:id`) al lenguaje visual de la referencia C (`design/prototipos/image.png`): más denso, ordenado y legible, sin cambiar reglas de negocio ni API. Es la pantalla insignia de Sonder y sirve de patrón para el resto del restyle.

## Historias de usuario
- Como comprador, quiero ver de un vistazo cuántos respondieron, el mejor total y el ahorro, para decidir rápido.
- Como comprador, quiero comparar proveedores en una sola tabla con filtros, para elegir sin saltar entre tarjetas.

## Criterios de aceptación
**CA-1** Dado el comparador con cotizaciones, Entonces el resumen se muestra como una sola franja de 4 KPIs divididos por líneas (ícono en círculo tenue, etiqueta, valor grande, nota gris), como en la referencia C.
**CA-2** Dado el comparador, Entonces hay una fila de filtros píldora con punto de color y contador: Todas · Mejor precio · Entrega más rápida · Seleccionada/Descartadas (según estado), más un buscador por proveedor. Filtrar no cambia los cálculos ni las insignias.
**CA-3** Dado el comparador, Entonces las propuestas se listan en una tabla (una fila por proveedor: proveedor con avatar de iniciales, total, diferencia vs mejor, entrega, pago, vigencia, insignias tipo chip y acción "Elegir ›" a la derecha).
**CA-4** Dado una fila, Cuando la expando, Entonces veo el detalle por artículo de ese proveedor; la matriz artículo × proveedor sigue disponible debajo (CA-6 de 005 se mantiene).
**CA-5** Dado la RFQ adjudicada, Entonces la fila seleccionada se distingue (chip "Seleccionada" verde) y las descartadas se atenúan; no hay botón "Elegir".
**CA-6** Nada se selecciona automáticamente y el flujo de adjudicación (modal, motivo, notificación) no cambia (CA-7 de 005).
**CA-7** Estados de carga (skeleton), vacío y error se conservan con el nuevo estilo.

## Reglas de negocio
- Sin cambios de API ni de datos. Solo presentación.
- Tokens de `docs/04-ux-ui.md`; la referencia C manda en densidad y forma.

## UX
- Encabezado compacto: folio + estado + prioridad, título, metadatos en una línea; acción primaria a la derecha.
- Chips de insignia con borde de color y texto (no solo color).
- Acciones de fila como botón secundario azul tenue "Elegir ›".
- Tabla con encabezados grises de 12 px, filas de 56 px, números tabulares.
- Responsive: en < 768 px la tabla hace scroll horizontal con columna de proveedor fija.

## Fuera de alcance
- Restyle de shell, sidebar y otras pantallas (specs posteriores).
- Paginación (una RFQ tiene pocas cotizaciones).

## Preguntas abiertas
- Ninguna.
