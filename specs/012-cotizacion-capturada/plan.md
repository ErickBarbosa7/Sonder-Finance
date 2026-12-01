# 012 · Plan

- Migración: `quotations.captured_by_id`, `source`, `attachment_path/name`; `suppliers.has_portal`, `email` opcional.
- `SubmitQuotation` con modo captura (origen, archivo privado en disco `local`, historial) y corrección del proveedor sobre una captura.
- `POST /rfqs/{rfq}/suppliers/{supplier}/quotation` y `GET /rfqs/{rfq}/quotations/{q}/attachment`.
- Alta "Sin acceso a Sonder" en `OnboardSupplier`; el directorio oculta proveedores sin portal.
- CA-9: `CreateRfq` manda "Crear mi contraseña y cotizar" a proveedores sin activar; `SdResetPage` entra solo y va a `volver`.
- Web: "Esperando respuesta" con "Capturar cotización", modal de captura, chip "Capturada · origen" y descarga; aviso de corrección en Suppliers.
