# 021 · Cotizar más fácil

**Estado:** Aprobada · **Apps:** Suppliers, API · **Depende de:** 005, 012 · **Entregable:** 2 (Sonder Proveedores)

## Objetivo
Que cotizar tome minutos y sin errores: la pantalla de cotizar es la pieza más importante del lado del proveedor.

## Criterios de aceptación
**CA-1** La lista de solicitudes de cotización tiene filtros (Por cotizar, Enviadas, Ganadas, No seleccionadas, Cerradas), búsqueda por empresa o folio y muestra cuánto falta para la fecha límite.
**CA-2** Al cotizar, el borrador se guarda solo en el dispositivo; si salgo y vuelvo, lo recupero con aviso "Recuperamos tu borrador".
**CA-3** Puedo agregar una nota por artículo (marca, presentación, sustituto) y una nota general; se ven en el comparador de la empresa.
**CA-4** Antes de enviar veo un resumen (subtotal, IVA, total, entrega, pago, vigencia) y confirmo.
**CA-5** Puedo corregir mi cotización mientras la solicitud siga abierta y antes de la fecha límite; la empresa ve "Corregida" con fecha y el historial lo registra.
**CA-6** Al cerrar la solicitud veo el resultado: "¡Ganaste!" o "No seleccionada", sin ver precios ni nombres de otros proveedores.

## Reglas de negocio
- RN-1 Un proveedor nunca ve datos de otros proveedores (005).

## Fuera de alcance
- Catálogo de productos y precios guardados (fuera del MVP).
