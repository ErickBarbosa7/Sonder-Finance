# 052 · Recepciones solo con mercancía pendiente

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** API, Business · **Depende de:** 006

## Objetivo
La pantalla Recepciones debe mostrar solo órdenes que aún tienen mercancía por recibir. Las ya recibidas y las cerradas no aparecen.

## Problema
Recepciones pedía la primera página de todas las órdenes y filtraba en el navegador. Las cerradas ocupaban lugares de la página de 20 y podían dejar fuera órdenes abiertas.

## Criterios de aceptación
**CA-1** Dado `GET /purchase-orders?pending_receipt=1`, cuando hay órdenes cerradas o borradores, entonces no aparecen.
**CA-2** Dado el mismo filtro, cuando una orden tiene todos sus artículos recibidos, entonces no aparece.
**CA-3** Dado el mismo filtro, cuando una orden tiene recepción parcial, entonces sí aparece.
**CA-4** Dado `GET /purchase-orders` sin el filtro, entonces el comportamiento no cambia.
**CA-5** Dado Recepciones, cuando se abre, entonces pide `pending_receipt=1`, pagina de 20 en 20 y muestra primero las entregadas.
**CA-6** Dado que se registra la última recepción de una orden, cuando se vuelve a Recepciones, entonces la orden ya no está.

## Reglas de negocio
- RN-1 Toda consulta filtra por `company_id` en el backend.
- RN-2 La lista general de Órdenes sigue mostrando todos los estados.
