# 076 · Las unidades deciden si la cantidad acepta decimales

**Estado:** Aprobada (Erick, 2026-12-07) · **Apps:** API, Business, Mobile (librería `ui`) · **Depende de:** 002, 006, 058

## Objetivo
Hoy cualquier cantidad acepta decimales: se puede registrar que llegaron mal "4.2 piezas de varilla". Que las unidades que se cuentan solo acepten enteros y las que se miden acepten decimales, en la API y en todas las pantallas donde se escribe una cantidad.

## Criterios de aceptación
**CA-1** Dado una solicitud nueva (Business o móvil), Entonces la unidad se elige de la lista: pieza, caja, paquete, juego, par, saco, rollo, cubeta, kit, servicio (se cuentan) y kg, tonelada, litro, metro, m3 (se miden). La API rechaza unidades fuera de la lista.
**CA-2** Dado una unidad que se cuenta, Entonces la cantidad solo acepta enteros; si se mide, hasta 2 decimales. El campo avanza de 1 en 1 o de 0.01 en 0.01 según la unidad.
**CA-3** Dado una cantidad con fracción en una unidad que se cuenta, al crear la solicitud, registrar una recepción o reabrir/corregir una orden, Entonces se rechaza con "{artículo} se cuenta por {unidad}: escribe un número entero." en la API y antes de enviar en Business y móvil.
**CA-4** Dado una cantidad válida, Entonces todo funciona igual que antes.
**CA-5** Dado artículos guardados con unidades que ya no están en la lista, Entonces al recibir o reabrir siguen aceptando decimales.

## Reglas de negocio
- RN-1 La lista vive en el enum `App\Support\Units\Unit` (API, fuente de verdad) y se copia en `UNITS` (librería `ui`) y `purchaseUnits` (móvil).

## Fuera de alcance
- Convertir entre unidades.
