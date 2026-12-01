# 013 · Comparador visual

**Estado:** Hecha · **Apps:** Business · **Depende de:** 005, 008

## Objetivo
Que el comprador entienda en 5 segundos a quién conviene comprarle, sin leer una tabla: una respuesta en una frase y barras que muestran precio y entrega de un vistazo. Sonder nunca elige solo; solo guía.

## Historias de usuario
- Como comprador, quiero ver de inmediato cuál es la cotización más barata y por cuánto, para decidir rápido.
- Como comprador, quiero ver precio y entrega lado a lado como barras, para notar diferencias sin hacer cuentas.
- Como admin, quiero entender por qué se eligió un proveedor cuando reviso una compra.

## Criterios de aceptación
**CA-1** Dado ≥ 1 cotización, Entonces arriba aparece un bloque "¿A quién le compro?" con una frase: "{Proveedor} es la más barata: {total}", seguida de "{monto} menos ({%}) que la siguiente" (si hay ≥ 2) y su entrega.
**CA-2** Dado que la más rápida no es la más barata, Entonces el bloque agrega una segunda línea: "{Proveedor} entrega más rápido: {n} días, por {monto} más."
**CA-3** Dado las cotizaciones, Entonces hay una gráfica de barras horizontales de total por proveedor, ordenada de menor a mayor; la más barata en verde, las demás en gris; monto alineado a la derecha.
**CA-4** Dado que la solicitud tiene total estimado, Entonces la gráfica muestra una línea punteada "Estimado {monto}"; las barras que lo rebasan muestran "+{monto} sobre lo estimado".
**CA-5** Dado las cotizaciones, Entonces junto a cada barra de total hay una barra de entrega en días; la más rápida lleva ícono de rayo y texto "Más rápida".
**CA-6** Dado la matriz por artículo, Entonces la celda con mejor precio de cada fila se marca en verde con "Mejor" y las demás muestran la diferencia "+{monto}" debajo del precio.
**CA-7** Dado la RFQ adjudicada, Entonces el bloque de respuesta cambia a "Elegiste a {Proveedor}" con el motivo registrado y, si no fue la más barata, "pagando {monto} más que la opción más barata".
**CA-8** Nada se selecciona automáticamente; las frases son informativas. La gráfica es accesible: cada barra tiene texto equivalente y el color nunca es el único indicador.
**CA-9** Dado una sola cotización, Entonces el bloque dice "Solo {Proveedor} cotizó: {total}" y no muestra comparativas.

## Reglas de negocio
- Sin cambios de API: todo se calcula con los datos actuales del comparador (`summary`, `quotations`, `rows`).
- Empates en total o entrega: se nombran ambos ("Empatan {A} y {B}").

## UX
- Orden de la pantalla: encabezado → bloque "¿A quién le compro?" → barras (total | entrega) → filtros y tabla de propuestas (008) → matriz por artículo.
- Barras en CSS (sin librería de gráficas), animación corta respetando `prefers-reduced-motion`.
- Montos con `tabular-nums`; en móvil las barras de entrega pasan debajo de las de total.

## Fuera de alcance
- Puntaje ponderado (precio/entrega/pago) configurable.
- Historial de precios por proveedor.

## Preguntas abiertas
- Ninguna.
