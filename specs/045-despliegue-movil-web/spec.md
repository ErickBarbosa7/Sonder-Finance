# 045 · Despliegue automático de la app móvil web

**Estado:** Aprobada · **Apps:** Mobile, repo · **Depende de:** 036

## Objetivo
Hoy la app móvil web (`app-sonder.netlify.app`) se compila en local y se sube a mano. Cada cambio en `main` debe publicarla sola, igual que Business y Suppliers.

## Historias de usuario
- Como equipo, quiero que al fusionar a `main` la app móvil web se publique sola, para no olvidar subirla ni arrastrar el build a mano.

## Criterios de aceptación
**CA-1** Dado un push a `main` que cambia `apps/mobile/**`, cuando corre el workflow, entonces compila `flutter build web --release --dart-define=API_URL=<url de producción>` y publica `build/web` en el sitio de Netlify de la app móvil.
**CA-2** Dado un push que no toca `apps/mobile/**`, entonces el workflow no corre. También se puede lanzar a mano (`workflow_dispatch`).
**CA-3** Antes de publicar corre `flutter analyze` y `flutter test`; si fallan, no se publica.
**CA-4** El token de Netlify, el ID del sitio y la URL del API viven en secretos/variables de GitHub, nunca en el repo.
**CA-5** El resumen del workflow muestra la URL publicada.

## Reglas de negocio
- RN-1 Versión de Flutter fija en el workflow (la misma que se usa en local).
- RN-2 Solo `main` publica a producción. Los PR solo compilan y prueban, sin publicar.

## UX
Sin cambios de interfaz.

## Fuera de alcance
- Builds nativos (APK, IPA) y tiendas.
- Previews por PR en Netlify.

## Preguntas abiertas
- Erick crea en Netlify un token personal (`NETLIFY_AUTH_TOKEN`) y copia el Site ID de `app-sonder` (`NETLIFY_MOBILE_SITE_ID`) como secretos del repo.
