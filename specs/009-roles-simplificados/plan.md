# 009 · Plan

- API: `CompanyRole` queda en `admin`, `buyer`, `requester`. Se reemplazan `owner`/`approver` en policies, controladores y `scopeVisibleTo`.
- Migración de datos `2026_12_02_000100_simplify_company_roles`: reasigna `owner` y `approver` a `admin` por empresa y borra los roles viejos. `down` es irreversible por diseño (recrea los roles vacíos).
- `CompanyUserController::guardLastAdmin` protege al último admin activo (CA-5).
- Notificación "solicitud enviada" va a todos los admin activos (RN-2).
- Seed: `admin@`, `compras@`, `empleado@` en la empresa principal.
- Web: tipos y etiquetas en `ui`, hints de roles en Usuarios, checks `hasAnyRole`. Mobile: etiquetas en Perfil.
- Docs: `docs/00-vision.md` y specs 001, 003–007.
