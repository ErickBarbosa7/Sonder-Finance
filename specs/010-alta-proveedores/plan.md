# 010 · Plan

- Migración: `suppliers.onboarded_by_company_id` (FK nullable) y `phone` opcional.
- `OnboardSupplier`: valida RFC y correo únicos con mensajes propios, crea usuario proveedor con contraseña aleatoria, `Supplier`, vínculo `active` y envía `SupplierOnboarded` (enlace a `/restablecer?invite=1` en Suppliers). `resend` limita 1 envío por minuto.
- Activación = restablecer contraseña; al restablecer se marca `email_verified_at`. `Supplier::pendingActivation()` = dado de alta por empresa y sin contacto verificado.
- Endpoints: `POST /suppliers`, `POST /suppliers/{supplier}/resend-invite` (admin, buyer).
- Business: botón "Agregar proveedor", modal `OnboardSupplierModal`, chip "Invitación pendiente" y "Reenviar invitación" en la tarjeta.
