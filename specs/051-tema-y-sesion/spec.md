# 051 · Tema por cuenta y sesión con vencimiento

**Estado:** Aprobada · **Apps:** API, Business, Suppliers, Landing, UI, Mobile · **Depende de:** 001, 011, 017, 029

## Objetivo
Que el tema y el tamaño de texto elegidos no se reinicien al entrar, y que la sesión deje de durar para siempre.

## Problema
- Las preferencias viven en `localStorage` (`sonder.prefs`) por origen. Landing, Business y Suppliers son orígenes distintos y cada dispositivo guarda las suyas, así que el tema se pierde al cambiar de app o de dispositivo.
- El token de Sanctum tiene `expiration = null`: una sesión nunca vence.

## Historias de usuario
- Como usuario, quiero que mi tema y tamaño de texto me sigan en todas las apps y dispositivos, para no configurarlos cada vez.
- Como administrador, quiero que las sesiones inactivas se cierren solas, para reducir el riesgo si alguien deja un equipo abierto.

## Criterios de aceptación
**CA-1** Dado un usuario que cambia tema o tamaño de texto, cuando guarda, entonces la API guarda sus preferencias en su cuenta.
**CA-2** Dado un usuario que inicia sesión en cualquier app o dispositivo, cuando carga su perfil, entonces se aplican las preferencias de su cuenta.
**CA-3** Dado un usuario sin preferencias guardadas, cuando entra, entonces se usan las del dispositivo y, si no hay, las predeterminadas.
**CA-4** Dado un cambio de preferencias sin red, cuando falla el guardado, entonces el cambio se aplica en el dispositivo y no se muestra error bloqueante.
**CA-5** Dado un token sin uso durante el tiempo de inactividad, cuando se usa de nuevo, entonces la API responde 401.
**CA-6** Dado un token con uso reciente, cuando se hace una petición, entonces el vencimiento por inactividad se renueva.
**CA-7** Dado un token que alcanzó la duración máxima absoluta, cuando se usa, entonces la API responde 401 aunque haya tenido uso reciente.
**CA-8** Dado un 401 en Business o Suppliers, cuando la app lo recibe, entonces limpia la sesión, muestra "Tu sesión venció. Entra de nuevo." y lleva al acceso.
**CA-9** Dado un cierre de sesión, cuando termina, entonces el token se revoca y las preferencias del dispositivo se conservan.
**CA-10** Dado el móvil (Flutter), cuando recibe 401, entonces vuelve a la pantalla de acceso con el mismo aviso.

## Reglas de negocio
- RN-1 Inactividad y duración máxima salen de `.env`/config (`SESSION_IDLE_MINUTES`, `SESSION_MAX_DAYS`); valores por defecto 480 min y 7 días. Nada hardcodeado.
- RN-2 Las preferencias validan contra enumeraciones con nombre (`theme`: light|dark|system; `text_size`: normal|large|xlarge).
- RN-3 Las preferencias son del usuario, no de la empresa; no se filtran por `company_id`.
- RN-4 Los tokens ya emitidos sin vencimiento quedan sujetos a las mismas reglas desde el despliegue (se evalúan por `created_at` y `last_used_at`).

## Diseño
- **API:** columna `users.preferences` (JSON, nullable); `GET /auth/me` la incluye; `PATCH /auth/preferences`. Middleware que compara `last_used_at` y `created_at` del token con la config y lo revoca. Comando programado que borra tokens vencidos (`sanctum:prune-expired`).
- **UI:** `PreferencesStore` aplica las de `me` al restaurar sesión y envía cambios a la API, con `localStorage` como caché. El interceptor maneja 401 con aviso.
- **Landing:** lee la caché local para pintar el tema antes del login.

## Fuera de alcance
- "Recordarme", sesiones por dispositivo y pantalla de sesiones activas.
