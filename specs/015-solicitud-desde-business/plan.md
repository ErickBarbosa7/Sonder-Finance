# 015 · Plan

- Migración: `purchase_requests.created_by_id` y `requester_name`.
- `CreatePurchaseRequest`: resuelve solicitante (otro usuario o texto libre), guarda quién capturó y lo anota en el historial; notifica a admins excepto solicitante y capturista.
- `StorePurchaseRequestRequest::authorize`: solo admin o buyer capturan a nombre de otro.
- Policy `decide`: el admin no decide lo que pidió o capturó, salvo único admin (nota en historial).
- `GET /users/options` para el selector "¿Quién lo pidió?".
- Web: `/solicitudes/nueva`, botón en Solicitudes, "capturada por" en el detalle, ayuda `new_request`.
- Ajuste visual de dropdowns (flecha propia, opciones con más información).
