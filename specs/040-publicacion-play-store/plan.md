# Plan · 040 Publicación en Google Play

## Mobile (`apps/mobile`)

### Identidad y build
- `android/app/build.gradle.kts`: `namespace` y `applicationId` a `com.sonder.platform`; leer `key.properties` para la firma de release; usar `signingConfigs.release` y dejar `debug` solo para debug.
- Mover `MainActivity.kt` a `android/app/src/main/kotlin/com/sonder/platform/MainActivity.kt` con `package com.sonder.platform`.
- `android/app/src/main/AndroidManifest.xml`: `android:label="Sonder"` y `<uses-permission android:name="android.permission.INTERNET"/>`.
- `android/key.properties.example`: plantilla de firma (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`).
- `.gitignore`: ignorar `key.properties`, `*.jks`, `*.keystore`.
- Ícono: usar `docs/img/play-store/logo.png` como fuente; generar mipmaps legacy y adaptive icon (background navy, foreground con el logo en zona segura).
- `pubspec.yaml`: versión `1.0.0+1` (primera versión de tienda).

### Privacidad y borrado
- Perfil: agregar «Política de privacidad» y «Eliminar mi cuenta».
- Dependencia `url_launcher` para abrir las páginas de la landing.
- URL pública configurable: `--dart-define=LANDING_URL=https://sonder-live.netlify.app` con valor por defecto.

## API (`apps/api`)
- Migración `account_deletion_requests`: `id`, `name`, `email`, `company`, `reason`, `status`, `ip`, `timestamps`.
- Modelo `AccountDeletionRequest`.
- `POST /v1/account-deletion-requests` (público, throttle): valida datos, guarda la solicitud y notifica por correo a soporte.
- `AccountDeletionRequested` (Notification) con enlace a la landing.
- Config: `SUPPORT_EMAIL` y `LANDING_URL` en `.env.example` y `config/app.php`.
- Pruebas de feature: crea solicitud, valida campos, no revela si el correo existe.

## Landing (`apps/web/projects/landing`)
- Componentes `privacidad.ts` y `eliminar-cuenta.ts` (standalone, `OnPush`).
- Rutas `/privacidad` y `/eliminar-cuenta` en `app.config.ts`.
- El formulario llama a `POST {apiUrl}/account-deletion-requests`.
- Enlaces en el pie de la landing.
- `environment.production.ts`: agregar `privacyUrl` y `deleteAccountUrl` si aplica.

## Documentación
- `docs/como-levantar-el-proyecto.md`: guía de arranque en lenguaje simple.
- `docs/08-publicacion-play-store.md`: guía de publicación.
- Actualizar `README.md` y `docs/07-despliegue.md` (hoy dice «Mobile: APK, sin tienda»).

## Pruebas
- Mobile: `flutter analyze`, `flutter test`, build de AAB y revisión del manifest fusionado (INTERNET, `com.sonder.platform`).
- API: `pest`, `pint --test`, `phpstan analyse`.
- Landing: `npx ng build landing` y pruebas de rutas.

## Riesgos
- El ícono debe verse bien en recorte circular (adaptive). Se genera zona segura.
- El keystore no se puede recuperar: si se pierde, no se pueden publicar actualizaciones. Se documenta el respaldo.
- Render gratuito duerme la API; la primera petición de los testers tarda ~1 minuto.
- El correo de soporte y la cuenta de Play dependen de Erick.
