# 038 · Plan
- `ui`: `isRequesterOnly(roles)` en `auth.models.ts`.
- landing: `entryUrl()` en `access-state.ts` decide el destino; lo usan `login-form` y `reset-form`.
- business: `roleGuard` manda a `mobileUrl` si el usuario es solo solicitante.
- `mobileUrl` en los environments de landing y business.
