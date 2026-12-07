# 051 · Plan

## API
- Migración `add_preferences_to_users` (JSON nullable). `User` castea `preferences` a `array`; `MeResource` la expone.
- Enums `ThemePreference` y `TextSizePreference`; `UpdatePreferencesRequest` valida contra ellos.
- `PATCH /auth/preferences` en `AuthController`.
- `config/sonder.php` → `session.idle_minutes` y `session.max_days` (`SESSION_IDLE_MINUTES`, `SESSION_MAX_DAYS`).
- `TokenLifetime::isExpired()` y `Sanctum::authenticateAccessTokensUsing` en `AppServiceProvider`. Sanctum renueva `last_used_at` en cada petición válida (CA-6).
- `sanctum:prune-expired --hours=24` diario en `routes/console.php`.

## Web
- `Me.preferences` en `ui`. `PreferencesStore` aplica las preferencias de la cuenta al cargar el usuario, las envía con `PATCH` al cambiarlas y deja `localStorage` como caché.
- El interceptor ya manda a `/login?expirada=1` ante 401; la landing conserva el parámetro y `LoginForm` muestra "Tu sesión venció. Entra de nuevo." (CA-8).

## Mobile
- `AuthController.expire()` marca `sessionExpiredProvider`; `LoginScreen` muestra el aviso (CA-10).

## Riesgos
- Usuarios con sesión abierta de más de 7 días salen al desplegar (RN-4); se documenta en `docs/07-despliegue.md`.
- Dos pestañas con preferencias distintas: gana el último cambio guardado.
