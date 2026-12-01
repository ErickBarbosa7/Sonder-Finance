# 016 · Plan

- Estado de vínculo `removed` con `removed_by`/`removed_at` en `company_supplier`.
- `ManageCompanySupplier`: `update` (solo alta propia sin activar; reenvía invitación si cambia el correo), `remove` (bloquea con trabajo abierto; borra si es error de captura; avisa al proveedor), `restore`.
- `InviteSupplier` reactiva un vínculo `removed`. `GET /suppliers` excluye quitados.
- Endpoints `PATCH` y `DELETE /suppliers/{supplier}`.
- Web: menú ⋯ en la tarjeta, modal de alta reutilizado para editar, confirmación al quitar, "Agregar de nuevo" en el directorio, texto en el portal del proveedor.
- Estilo global de checkbox y radio.
