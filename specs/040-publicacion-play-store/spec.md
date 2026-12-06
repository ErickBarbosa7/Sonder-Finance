# 040 · Publicación en Google Play

**Estado:** Aprobada · **Apps:** Mobile, API, Landing · **Depende de:** 035, 038

## Objetivo
Dejar Sonder Mobile lista para distribuirse en Google Play (primero prueba cerrada, luego producción) sin depender de un APK instalado a mano: firma de producción, ícono y nombre, permiso de red, política de privacidad y eliminación de cuenta.

## Historias de usuario
- Como empleado solicitante, quiero instalar Sonder desde Google Play, para recibir actualizaciones sin descargar archivos.
- Como responsable de la empresa, quiero que la app cumpla las reglas de Play (privacidad y borrado de cuenta), para publicarla sin bloqueos.
- Como Erick, quiero una guía clara de publicación, para subir y mantener la app sin depender de un experto.

## Criterios de aceptación
**CA-1** Dado el proyecto Android, cuando se compila en release, entonces el `applicationId` es `com.sonder.platform`, el nombre visible es «Sonder» y el permiso `INTERNET` está declarado en el manifest principal.
**CA-2** Dado el build de release, cuando se firma, entonces usa un keystore de producción leído desde `key.properties` y no la llave de depuración.
**CA-3** Dado el repositorio, cuando se revisa, entonces `key.properties` y los keystores están ignorados y no se versionan; solo se incluye `key.properties.example`.
**CA-4** Dado un dispositivo Android, cuando se instala el AAB de release, entonces el ícono y el nombre de la app corresponden a la marca Sonder.
**CA-5** Dado el build de release, cuando se ejecuta `flutter build appbundle --release --dart-define=API_URL=…`, entonces el AAB apunta a la API de producción y contiene el permiso `INTERNET`.
**CA-6** Dado un usuario en la app, cuando entra a Perfil, entonces ve «Política de privacidad» y «Eliminar mi cuenta»; el segundo abre la página web de eliminación.
**CA-7** Dado un visitante de la landing, cuando abre `/privacidad`, entonces ve el aviso de privacidad en español.
**CA-8** Dado un visitante de la landing, cuando envía el formulario de `/eliminar-cuenta`, entonces la API registra la solicitud y responde con confirmación.
**CA-9** Existe `docs/08-publicacion-play-store.md` con requisitos, firma, assets, pasos de Play Console, pruebas y checklist.
**CA-10** Existe `docs/como-levantar-el-proyecto.md` con pasos de arranque en lenguaje no técnico.
**CA-12** Dado un usuario en Business o Suppliers, cuando entra a Configuración, entonces ve «Eliminar mi cuenta» en el bloque «Tu cuenta», que abre `/eliminar-cuenta` de la landing en otra pestaña; si no hay `LANDING_URL`, el enlace no aparece.
**CA-11** Dado el repo, cuando se ejecutan `flutter analyze`, `flutter test`, `pest`, `pint` y `ng build landing`, entonces pasan sin errores.

## Reglas de negocio
- RN-1 La app se distribuye como Android App Bundle (AAB); no se publican APK.
- RN-2 `targetSdk` 36 (Android 16) y `minSdk` 24; requisito de Google Play desde 2026.
- RN-3 El keystore de producción y sus contraseñas viven fuera del repositorio; los resguarda Erick.
- RN-4 El borrado de cuenta se atiende por solicitud (formulario web + enlace in-app); la retención queda documentada en el aviso de privacidad.
- RN-5 No se envía ningún dato real a servicios externos sin autorización de Erick.
- RN-6 Los textos de la ficha y la política de privacidad van en español (México).

## UX
- Configuración (Business y Suppliers): enlace «Eliminar mi cuenta» en «Tu cuenta».
- Perfil: dos filas nuevas al final («Política de privacidad», «Eliminar mi cuenta»).
- Landing: páginas `/privacidad` y `/eliminar-cuenta` con el estilo editorial existente.
- Formulario de eliminación: correo, nombre, empresa y motivo opcional; mensaje de confirmación claro.

## Fuera de alcance
- Publicación en App Store (iOS).
- Notificaciones push.
- CI/CD automático para builds de tienda.
- Dominio propio.

## Preguntas abiertas
- Cuenta de Google Play: personal u organización (define 12 testers/14 días).
- Correo de soporte definitivo para el aviso de privacidad y las solicitudes.
