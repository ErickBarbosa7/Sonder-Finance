# 046 · Compra directa sin proveedores registrados

**Estado:** Hecha (aprobada 2026-12-06) · **Apps:** Business, API · **Depende de:** 006, 010, 012, 043

## Objetivo
Una empresa nueva no tiene proveedores. Hoy la compra directa (006 · CA-2) exige elegir uno activo y, sin ninguno, no deja emitir la orden. La empresa debe poder (a) registrar al proveedor sin salir del flujo, o (b) guardar la orden como borrador sin proveedor y emitirla cuando lo tenga.

## Historias de usuario
- Como comprador o admin de una empresa nueva, quiero registrar un proveedor desde la compra directa, para emitir mi primera orden sin pasar antes por Proveedores.
- Como comprador, quiero guardar la orden como borrador sin elegir proveedor, para no perder ítems y precios mientras decido a quién comprar.
- Como comprador, quiero abrir un borrador, elegir proveedor y emitirlo.

## Criterios de aceptación
**CA-1** Dado que no tengo proveedores activos, Cuando abro "Compra directa", Entonces veo el aviso y el botón "Registrar proveedor". Con proveedores activos veo el enlace "Registrar proveedor nuevo" bajo el selector.
**CA-2** Dado "Registrar proveedor", Cuando lo uso, Entonces se abre el formulario de 010/043 (con "Sin acceso", 012) sobre la compra directa, que conserva lo capturado.
**CA-3** Dado que guardo el proveedor, Entonces queda con vínculo `active`, la lista se recarga y queda elegido.
**CA-4** Dado la compra directa sin proveedor, Cuando uso "Guardar borrador", Entonces se crea una OC en estado `draft` con ítems, precios, IVA y condiciones; sin folio, sin notificación, y la solicitud NO cambia de estado.
**CA-5** Dado un borrador, Cuando lo abro, Entonces puedo editar precios, IVA, días, condiciones y proveedor; elegir proveedor activo o registrar uno nuevo.
**CA-6** Dado un borrador con proveedor elegido, Cuando uso "Emitir orden de compra", Entonces se asigna folio `OC-#####`, pasa a `issued`, la solicitud pasa a `ordered` y se notifica al proveedor (igual que 006 · CA-1/CA-2).
**CA-7** Dado un borrador sin proveedor, Cuando intento emitir, Entonces 422 "Elige un proveedor para emitir la orden." y no cambia nada.
**CA-8** Dado un borrador, Cuando lo elimino, Entonces desaparece y la solicitud queda libre para otra orden. Solo se elimina en `draft` (en otro estado, 409).
**CA-9** Dado una solicitud con borrador, Cuando intento crear otra orden o borrador, Entonces 409 "Esta solicitud ya tiene orden de compra." (006 · RN-5 cuenta borradores).
**CA-10** Dado un borrador, Entonces el proveedor no lo ve, el PDF no se genera y el borrador aparece en Órdenes con etiqueta "Borrador" y sin folio.
**CA-11** Dado un usuario `requester`, Entonces no crea, edita, emite ni elimina borradores (403).

## Reglas de negocio
- RN-1 Nuevo estado `draft`. Transiciones: `draft` → `issued`. `draft` no pasa por los pasos del proveedor (006 · RN-3).
- RN-2 `supplier_id` y `folio` son nulos solo mientras la orden es `draft`. Al pasar a `issued` ambos son obligatorios.
- RN-3 El folio se consume al emitir, no al guardar el borrador (sin huecos en la numeración).
- RN-4 Emitir exige proveedor con vínculo `active` (006 · RN-6) y solicitud `approved` o `in_sourcing`.
- RN-5 Toda consulta filtra por `company_id` en el backend. Un borrador solo lo ve su empresa.
- RN-6 Quitar un proveedor (016) cuenta un borrador asignado como trabajo en curso.
- RN-8 Con un borrador no se abre RFQ para esa solicitud (409): primero se emite o se elimina el borrador.
- RN-7 Nada hardcodeado: IVA, etiquetas y textos salen de las mismas fuentes que 006.

## UX
- Compra directa: dos acciones al pie, "Guardar borrador" (secundaria) y "Emitir orden de compra" (primaria). Proveedor ya no es obligatorio para guardar; sí para emitir.
- Aviso vacío: "Aún no tienes proveedores. Registra el primero o guarda la orden como borrador."
- Órdenes: etiqueta "Borrador", sin folio ("Sin folio"), filtro por estado incluye Borrador.
- Detalle de borrador: formulario editable + "Emitir" + "Eliminar borrador" (con confirmación).
- Toast al guardar: "Guardamos el borrador. Emítelo cuando tengas proveedor."

## Fuera de alcance
- Proveedor en texto libre sin registrar.
- Borradores a partir de cotizaciones (RFQ).
- Alta rápida de proveedor con menos campos que 010.

## Preguntas abiertas
- Ninguna.
