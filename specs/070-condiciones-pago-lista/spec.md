# 070 · Condiciones de pago con lista y "Otro"

**Estado:** Aprobada (Erick, 2026-12-07) · **Apps:** Suppliers, Business (librería `ui`) · **Depende de:** 005

## Objetivo
Hoy las condiciones de pago se escriben a mano (Suppliers sugiere algunas, Business no). Que se elijan de una lista y solo se escriban cuando son distintas, para que las cotizaciones se comparen con los mismos textos.

## Criterios de aceptación
**CA-1** Dado el campo "Condiciones de pago" al cotizar (Suppliers) o al capturar una cotización (Business), Entonces es un dropdown con: Contado, Contado contra entrega, Anticipo 50% y resto contra entrega, Crédito 15 días, Crédito 30 días, Crédito 60 días y "Otro (escribir)".
**CA-2** Dado "Otro (escribir)", Entonces aparece un campo de texto (máx. 120 caracteres) y lo escrito es lo que se guarda.
**CA-3** Dado una cotización guardada con un texto que no está en la lista, Cuando se edita, Entonces abre en "Otro" con ese texto.
**CA-4** Dado el campo vacío al enviar, Entonces muestra el mismo error que hoy.

## Reglas de negocio
- RN-1 La API no cambia: `payment_terms` sigue siendo texto.
- RN-2 La lista vive en la constante `PAYMENT_TERMS` de la librería `ui`.

## Fuera de alcance
- Filtrar o agrupar por condición de pago en el comparador.
