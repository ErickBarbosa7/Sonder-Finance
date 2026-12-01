# 002 · Solicitudes de compra (recortada)

**Estado:** Aprobada · **Apps:** Mobile (crear), Business (consultar) · **Depende de:** 001

> Recorte acordado el 2026-11-30: llegar antes a cotizaciones (005). Quitados: borradores, edición, adjuntos y comentarios.

## Objetivo
Que un empleado pida lo que necesita desde su celular en menos de 1 minuto y vea su avance.

## Historias de usuario
- Como empleado, quiero crear una solicitud con uno o varios artículos, prioridad y fecha requerida.
- Como empleado, quiero ver el estado y la línea de tiempo de mis solicitudes.
- Como comprador o admin, quiero ver y filtrar todas las solicitudes de la empresa.

## Criterios de aceptación
**CA-1** Dado el formulario, Cuando capturo título, ítems (descripción, cantidad, unidad, precio estimado opcional), prioridad y fecha, y envío, Entonces se crea con folio `SOL-00001` (consecutivo por empresa) en estado `pending`.
**CA-2** Dado una solicitud sin ítems, con cantidad ≤ 0 o con fecha pasada, Cuando envío, Entonces recibo el error por campo y no se crea.
**CA-3** Dado Mobile, Entonces veo solo mis solicitudes con folio, título, estado, total estimado y fecha, con filtro por estado y pull-to-refresh.
**CA-4** Dado el detalle, Entonces veo los ítems y la línea de tiempo de estados (quién, cuándo, comentario).
**CA-5** Dado una solicitud `pending` propia, Cuando la cancelo, Entonces pasa a `cancelled`.
**CA-6** Dado Business, Entonces veo todas las solicitudes con filtro por estado y búsqueda por folio o título.
**CA-7** Dado una solicitud de otra empresa, Entonces la API responde 404.
**CA-8** Dado un usuario con solo el rol `requester`, Entonces no ve solicitudes de otras personas.

## Reglas de negocio
- RN-1 El departamento se toma del perfil del solicitante.
- RN-2 Prioridad: `low`, `normal`, `high`, `urgent`.
- RN-3 Total estimado = Σ cantidad × precio estimado.
- RN-4 Cada cambio de estado se guarda en `status_histories`.

## Fuera de alcance (por ahora)
Borradores, edición, adjuntos, comentarios.
