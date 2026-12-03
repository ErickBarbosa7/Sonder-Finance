# 036 · App móvil publicada como web

**Estado:** Aprobada (2026-12-02)

## Contexto
El equipo solo tiene iPhone. Compilar para iOS exige Mac y cuenta de Apple Developer, así que el APK de la spec 035 no sirve para probar en el teléfono. Flutter compila la misma app para web y Safari la puede añadir a la pantalla de inicio.

## Alcance
- Activar la plataforma web en `apps/mobile` (carpeta `web/`), sin cambiar código de `lib/`.
- Publicar el build en un cuarto sitio de Netlify: `app-sonder.netlify.app`.
- Añadir ese origen a `CORS_ALLOWED_ORIGINS` en Render.

## Fuera de alcance
- Compilar para iOS o publicar en App Store.
- Notificaciones push y modo sin conexión.

## Criterios de aceptación
- CA-1: `flutter build web --release --dart-define=API_URL=<api>` termina sin errores.
- CA-2: El sitio abre en Safari de iPhone y se puede añadir a la pantalla de inicio con el nombre "Sonder".
- CA-3: Recargar una ruta interna no da 404 (`web/_redirects`).
- CA-4: Iniciar sesión funciona sin errores de CORS.

## Despliegue
Netlify no trae Flutter, así que el build se hace en local y se sube la carpeta `apps/mobile/build/web` (Netlify Drop o `netlify deploy --prod --dir build/web`).
