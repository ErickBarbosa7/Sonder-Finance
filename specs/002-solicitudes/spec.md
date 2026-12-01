# 002 · Solicitudes de compra

**Estado:** Borrador · **Apps:** Mobile (crear), Business (consultar) · **Depende de:** 001

## Objetivo
Que un empleado pida lo que necesita desde su celular en menos de 1 minuto y vea su avance.

## Historias de usuario
- Como empleado, quiero crear una solicitud con uno o varios artículos, prioridad y fecha requerida.
- Como empleado, quiero adjuntar fotos o documentos.
- Como empleado, quiero ver el estado y la línea de tiempo de mis solicitudes.
- Como comprador/admin, quiero ver y filtrar todas las solicitudes de la empresa.

## Criterios de aceptación
**CA-1** Dado el flujo de nueva solicitud, Cuando completo ítems (descripción, cantidad, unidad), prioridad, fecha y envío, Entonces se crea con folio `SOL-#####` y estado `pending`.
**CA-2** Dado salgo del flujo sin enviar, Entonces queda guardada como `draft` y puedo continuarla.
**CA-3** Dado una cantidad ≤ 0 o sin ítems, Cuando intento enviar, Entonces veo el error en el campo y no se envía.
**CA-4** Dado adjunto foto de cámara, Entonces se comprime y sube (máx. 10 MB, jpg/png/pdf).
**CA-5** Dado mis solicitudes, Entonces veo lista con folio, título, estado (badge), fecha; filtro por estado; pull-to-refresh.
**CA-6** Dado el detalle, Entonces veo ítems, adjuntos, comentarios y línea de tiempo de estados con quién y cuándo.
**CA-7** Dado solicitud en `draft` o `pending`, Cuando la cancelo, Entonces pasa a `cancelled` con motivo.
**CA-8** Dado Business, Entonces lista todas las solicitudes con filtros (estado, departamento, prioridad, fecha, búsqueda) persistidos en URL.

## Reglas de negocio
- RN-1 Departamento se toma del perfil del solicitante.
- RN-2 Fecha requerida ≥ hoy.
- RN-3 Prioridad: baja, normal, alta, urgente.
- RN-4 Solo el solicitante edita en `draft` o `changes_requested`.

## UX
Flujo de 4 pasos con barra de progreso (ver `docs/04-ux-ui.md`). Unidades sugeridas: pieza, saco, caja, metro, kg, litro, servicio. Pantalla de éxito: "Solicitud SOL-00025 enviada. Te avisaremos cuando sea revisada."
