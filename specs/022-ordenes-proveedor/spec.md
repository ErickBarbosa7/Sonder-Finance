# 022 · Órdenes y entregas del proveedor

**Estado:** Borrador · **Apps:** Suppliers, API · **Depende de:** 006 · **Entregable:** 2 (Sonder Proveedores)

## Objetivo
Que el proveedor dé seguimiento a cada orden hasta la entrega y sepa qué recibió su cliente.

## Criterios de aceptación
**CA-1** Lista de órdenes con filtros (Nuevas, En proceso, Entregadas, Cerradas), búsqueda y fecha comprometida de entrega (emisión + días de entrega).
**CA-2** Detalle con línea de tiempo (emitida, aceptada, en proceso, entregada, recibida parcial/completa, cerrada) y quién hizo cada paso.
**CA-3** Al marcar "Entregada" puedo agregar una nota de entrega (ej. número de guía) que ve la empresa.
**CA-4** Veo lo que la empresa registró como recibido por artículo; si fue parcial, qué falta.
**CA-5** Puedo descargar la orden de compra como PDF para mi administración.

## Fuera de alcance
- Facturación electrónica (CFDI) y pagos (fuera del MVP).
