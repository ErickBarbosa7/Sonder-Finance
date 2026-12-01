# Tasks · 028 Conexión entre empresas y proveedores en ambos sentidos

- [x] T1 Migración, `LinkStatus::Requested` y campos de empresa y vínculo (CA-1).
- [x] T2 `UpdateCompanyRequest` y `CompanyController`: visibilidad solo para admin, ciudad, categorías y descripción; prueba (CA-1, RN-1).
- [x] T3 `RequestConnection`, directorio de empresas y envío de solicitud; pruebas de reglas: apagada, vínculo previo, invitación abierta, 30 días, tope de 10 (CA-2, CA-3, CA-7, RN-2, RN-3).
- [ ] T4 `RespondConnectionRequest` y `CancelConnectionRequest` con notificaciones; pruebas (CA-4, CA-5, CA-6).
- [ ] T5 Auditar y ajustar consultas existentes para ignorar `requested`; prueba de aislamiento en ambos sentidos (CA-8, RN-5).
- [ ] T6 Business: tarjeta "Visible para proveedores" en Configuración (CA-1).
- [ ] T7 Business: pestaña "Solicitudes" en Proveedores con aceptar y rechazar (CA-4, CA-5, CA-6).
- [ ] T8 Suppliers: tipos y API de directorio, solicitudes y cancelación (CA-2, CA-3).
- [ ] T9 Suppliers: pestañas de Empresas y "Descubrir" con "Pedir conexión" (CA-2, CA-3, CA-7).
- [ ] T10 Suppliers: pestaña "Enviadas" con estados y cancelar (CA-3, CA-6).
- [ ] T11 Revisión manual a 390 px y 1440 px, claro y oscuro; actualizar `docs/04-ux-ui.md` y `specs/README.md`.
