# Publicar Sonder Mobile en Google Play

Esta guía explica **qué implica** publicar la app Android de Sonder y **cómo hacerlo**, sin tecnicismos innecesarios. La app se publica como **Android App Bundle (AAB)** y se distribuye primero en **prueba cerrada**, luego en producción.

---

## 1. Qué implica publicar en Google Play

Publicar no es solo “subir un archivo”. Implica:

1. **Una cuenta de desarrollador** de Google Play (pago único de $25 USD).
2. **Verificar tu identidad** (documento) y, si es cuenta de empresa, datos de la organización.
3. **Firmar la app** con una llave secreta (keystore). Si se pierde, no puedes publicar actualizaciones.
4. **Preparar la ficha**: nombre, descripciones, ícono, capturas, categoría y contacto.
5. **Declarar privacidad y seguridad**: política de privacidad, Data safety y eliminación de cuenta.
6. **Pasar una revisión** de Google (puede tardar horas o días).
7. **Mantenerla**: cada actualización necesita una versión nueva y, si cambias permisos, una nueva revisión.

### Requisitos vigentes (2026)

| Regla | Cómo está Sonder |
|-------|------------------|
| `targetSdk` 36 (Android 16) | ✅ Flutter 3.50 lo usa por defecto |
| Publicar como AAB | ✅ Se documenta aquí |
| Cuenta personal nueva: 12 testers durante 14 días en prueba cerrada | ⏳ Depende del tipo de cuenta |
| Política de privacidad pública | ✅ `/privacidad` en la landing |
| Eliminación de cuenta (in-app + web) | ✅ Perfil → Eliminar mi cuenta + `/eliminar-cuenta` |
| Data safety en Play Console | ⏳ Se llena al publicar |
| 16 KB page size (desde feb 2027) | ✅ Flutter 3.50 lo soporta |

---

## 2. Antes de empezar

Ten a la mano:

- La cuenta de Google Play Developer (o créala en <https://play.google.com/console>).
- Un correo de soporte real (hoy el código usa `soporte@sonder.mx`; cámbialo si aplica).
- La URL de la landing en producción: `https://sonder-live.netlify.app`.
- La URL de la API en producción: `https://sonder-api-kt86.onrender.com`.
- El archivo del ícono: `docs/img/play-store/logo.png` (el ícono de Play ya está en `docs/img/play-store/icon-512.png`).
- Acceso a este repositorio en la computadora donde compilarás.

> **Cuenta personal vs. organización:** si la cuenta se creó después del 13 de noviembre de 2023 y es **personal**, Google exige una prueba cerrada con **12 testers durante 14 días** antes de dar acceso a producción. Las cuentas de organización (empresa) normalmente no lo exigen.

---

## 3. Generar la llave de firma (keystore)

Esto se hace **una sola vez**. Guarda el archivo y las contraseñas en un lugar seguro (gestor de contraseñas y respaldo). **Nunca** subas el keystore ni `key.properties` al repositorio.

Abre una terminal y ejecuta (cambia la ruta si quieres):

```bash
keytool -genkeypair -v -keystore ~/sonder-upload.jks -keyalg RSA \
  -keysize 2048 -validity 10000 -alias sonder
```

Te pedirá una contraseña y algunos datos (nombre, organización, ciudad, país). Al final tendrás el archivo `sonder-upload.jks`.

> `keytool` viene con Java, que ya instalaste con Android Studio.

### Configurar el proyecto para firmar

1. Copia la plantilla:

```bash
cp apps/mobile/android/key.properties.example apps/mobile/android/key.properties
```

2. Abre `apps/mobile/android/key.properties` y completa:

```properties
storeFile=/ruta/absoluta/a/sonder-upload.jks
storePassword=TU_CONTRASENA_DEL_KEYSTORE
keyAlias=sonder
keyPassword=TU_CONTRASENA_DEL_ALIAS
```

3. Comprueba que el archivo **no** aparezca en Git:

```bash
git status --short apps/mobile/android/key.properties
```

No debe mostrarlo (está ignorado). Si aparece, **no hagas commit**.

---

## 4. Compilar el AAB de producción

Desde la carpeta del proyecto:

```bash
cd apps/mobile
flutter pub get
flutter build appbundle --release \
  --dart-define=API_URL=https://sonder-api-kt86.onrender.com/api/v1 \
  --dart-define=LANDING_URL=https://sonder-live.netlify.app
```

El archivo queda en:

```
apps/mobile/build/app/outputs/bundle/release/app-release.aab
```

### Comprobar que quedó bien

```bash
# ¿Está firmado con tu llave?
jarsigner -verify -verbose -certs apps/mobile/build/app/outputs/bundle/release/app-release.aab | head

# ¿Tiene el paquete y el permiso correctos? (con bundletool, opcional)
# Debe decir package="com.sonder.platform" y android.permission.INTERNET
```

También puedes revisar la versión en `apps/mobile/pubspec.yaml`:

```yaml
version: 1.0.0+1
#         │     └── versionCode (entero, debe subir en cada envío)
#         └──────── versionName (lo que ve el usuario)
```

Para la siguiente actualización sube el número: `1.0.1+2`, `1.0.2+3`, etc.

---

## 5. Paso a paso en Play Console

### 5.1 Crear la app

1. Entra a <https://play.google.com/console>.
2. **Crear app**.
3. Nombre: **Sonder**.
4. Idioma predeterminado: **Español (México)**.
5. Tipo: **Aplicación**.
6. Gratis.
7. Acepta las declaraciones.

### 5.2 Completar “Configurar la app”

En el menú izquierdo verás tareas pendientes. Complétalas:

- **Privacidad:** política de privacidad → `https://sonder-live.netlify.app/privacidad`.
- **Acceso a la app:** indica si requiere inicio de sesión. Sí lo requiere. Proporciona una cuenta demo para revisores (por ejemplo, `empleado@sonder.test` / `password`) si te la piden.
- **Anuncios:** la app no tiene anuncios.
- **Clasificación de contenido:** cuestionario de Google (app de negocios, sin contenido sensible).
- **Público objetivo:** adultos (uso empresarial).
- **Seguridad de los datos (Data safety):** declara qué datos recabas (nombre, correo, empresa, solicitudes), que viajan cifrados, y que puedes eliminar la cuenta.
- **Eliminación de cuenta:** activa la opción y usa `https://sonder-live.netlify.app/eliminar-cuenta`.
- **Aplicaciones de gobierno / noticias:** no aplica.
- **Permisos sensibles:** la app solo usa internet; no pide cámara, ubicación ni contactos.

### 5.3 Ficha de la tienda

Necesitas:

| Elemento | Especificación | Dónde |
|----------|----------------|-------|
| Nombre | Máx. 30 caracteres | `Sonder` |
| Descripción corta | Máx. 80 caracteres | Ver abajo |
| Descripción completa | Máx. 4000 caracteres | Ver abajo |
| Ícono | PNG 512×512 | `docs/img/play-store/icon-512.png` (generado de `docs/img/play-store/logo.png`) |
| Gráfico destacado | PNG/JPG 1024×500 | `docs/img/play-store/feature-graphic-1024x500.png` |
| Capturas de teléfono | 2 a 8, 9:16 | `docs/img/play-store/phone/` (7 capturas, 1080×1920) |
| Capturas de plegables | 3 a 8: 1:1, 4:3 y 10:16 | `docs/img/play-store/foldable/` (4 capturas) |
| Categoría | Negocios | |
| Correo de contacto | soporte@sonder.mx (o el real) | |
| Política de privacidad | URL pública | `https://sonder-live.netlify.app/privacidad` |

> **Al retomar capturas:** desactiva TalkBack en el emulador; si no, aparece un marco verde en la pantalla. Para plegables usa `adb shell wm size 1600x1600` (1:1), `2048x1536` (4:3) y `1080x1728` (10:16), y al terminar `adb shell wm size reset`.

**Descripción corta sugerida (72/80):**

```text
Solicita material, sigue su aprobación y recibe avisos desde tu celular.
```

**Descripción completa sugerida:**

```text
Sonder es la app de compras de tu empresa. Pide lo que necesitas desde el celular, sin correos, llamadas ni hojas de cálculo.

¿Qué puedes hacer?
• Crear solicitudes de compra en segundos: agrega artículos, cantidades y unidades.
• Indicar la prioridad y la fecha en que necesitas el material.
• Ver el estado de cada solicitud: pendiente, aprobada, rechazada u ordenada.
• Consultar el seguimiento completo: quién aprobó, cuándo y qué orden de compra se emitió.
• Recibir avisos cuando tu solicitud cambia de estado.
• Ver un resumen rápido de tus solicitudes pendientes, aprobadas y rechazadas.

Pensada para equipos de trabajo
Sonder conecta a quien necesita el material con quien lo aprueba y lo compra. Tu empresa administra aprobaciones, proveedores y cotizaciones desde el panel web de Sonder; tú solo pides y das seguimiento.

Seguridad y privacidad
Cada empresa ve únicamente su propia información. Puedes eliminar tu cuenta en cualquier momento desde tu perfil.

Para usar Sonder necesitas una cuenta proporcionada por tu empresa.

¿Necesitas ayuda? Escríbenos a soporte@sonder.mx.
```

> **Si cambias el logo:** reemplaza `docs/img/play-store/logo.png`, vuelve a generar los íconos de `apps/mobile/android/app/src/main/res/mipmap-*` y el de Play (`docs/img/play-store/icon-512.png`). El logo actual es cuadrado, con fondo navy y la marca centrada, así que funciona bien como ícono full-bleed.

### 5.4 Subir el AAB

1. Menú **Probar y lanzar → Prueba interna** (o **Prueba cerrada** si vas directo a los 12 testers).
2. **Crear nueva versión**.
3. Sube `app-release.aab`.
4. Escribe las notas de la versión: “Primera versión de Sonder Mobile”.
5. Guarda y revisa.

### 5.5 Prueba cerrada (recomendado)

1. Crea una lista de testers con sus correos de Google.
2. Comparte el enlace de inscripción.
3. Espera a que instalen y usen la app.
4. Si es cuenta personal nueva: **12 testers durante 14 días continuos**.
5. Cuando se cumpla, solicita acceso a producción desde el panel.

### 5.6 Producción

1. **Probar y lanzar → Producción → Crear nueva versión**.
2. Sube el mismo AAB (o uno nuevo con versión mayor).
3. Revisa que no haya tareas pendientes.
4. Envía a revisión.
5. Google revisa y publica. Recibirás un correo.

---

## 6. Data safety (qué declarar)

Responde con honestidad. Para Sonder, lo esperado es:

- **Datos recopilados:** nombre, correo electrónico, empresa, teléfono (opcional), contenido de solicitudes y adjuntos.
- **Datos compartidos:** solo con proveedores de infraestructura (Render, Netlify, Brevo). No se venden.
- **Cifrado en tránsito:** sí (HTTPS).
- **Eliminación de cuenta:** sí, mediante solicitud.
- **Publicidad:** no.
- **Rastreo entre apps:** no.

> Si más adelante agregas analítica, publicidad o notificaciones push, actualiza esta sección.

### Atender las solicitudes de eliminación

Las solicitudes llegan a `SUPPORT_EMAIL` y a la tabla `account_deletion_requests`. Para cumplir lo que promete la página:

1. Confirma por correo que quien solicita es el titular de la cuenta.
2. Elimina o anonimiza sus datos personales y su membresía a la empresa.
3. Conserva solo lo que la ley o la empresa deban mantener (registros contables/fiscales hasta 5 años; registro de la baja hasta 2 años).
4. Confirma al usuario que la baja quedó hecha, dentro de un máximo de 30 días naturales.
5. Las copias de seguridad cifradas se depuran en un máximo de 90 días.

No borres los registros que pertenezcan a la empresa si deben conservarse por ley; desvincúlalos de la persona o anonimízalos.

---

## 7. Actualizaciones futuras

1. Cambia la versión en `apps/mobile/pubspec.yaml` (`version: 1.0.1+2`).
2. Compila de nuevo el AAB con los mismos comandos.
3. Súbelo a Play Console.
4. Si cambias permisos o funciones sensibles, Google pedirá una revisión adicional.

> **Nunca pierdas el keystore.** Sin él no puedes firmar actualizaciones. Haz al menos dos respaldos seguros.

---

## 8. Problemas comunes

| Problema | Solución |
|----------|----------|
| “App bundle was signed with the wrong key” | Usaste otro keystore. Revisa `key.properties` y usa el mismo de la primera publicación. |
| “Version code already used” | Sube el número después del `+` en `pubspec.yaml`. |
| “Release app bundle failed to strip debug symbols” | Falta Android SDK Command-line Tools. Instálalo desde Android Studio → SDK Manager → SDK Tools → *Android SDK Command-line Tools (latest)*, acepta licencias (`flutter doctor --android-licenses`) y vuelve a compilar. |
| “Target SDK too low” | Verifica que `targetSdk` sea 36 (Flutter 3.50 lo pone solo). |
| “Privacy policy URL is invalid” | Abre `https://sonder-live.netlify.app/privacidad` en el navegador; debe cargar sin error. |
| La app no carga datos en producción | Revisa que el AAB se haya compilado con `--dart-define=API_URL=https://sonder-api-kt86.onrender.com/api/v1`. Render gratuito tarda ~1 minuto en despertar. |
| No aparecen los testers | Confirma que aceptaron la invitación y que usan el mismo correo de Google. |
| El ícono se ve cortado | El ícono usa una zona segura para recortes. Si se corta, ajusta `docs/img/play-store/logo.png` y vuelve a generar los mipmaps. |

---

## 9. Lista de verificación final

- [ ] Cuenta de Google Play creada y verificada.
- [ ] `applicationId` es `com.sonder.platform`.
- [ ] `android:label` es `Sonder` e ícono de marca.
- [ ] Permiso `INTERNET` en el manifest principal.
- [ ] `key.properties` creado y **fuera** de Git.
- [ ] Keystore respaldado en dos lugares seguros.
- [ ] AAB de release compilado con `API_URL` de producción.
- [ ] AAB firmado con la llave de producción (no debug).
- [ ] `/privacidad` y `/eliminar-cuenta` cargan en producción.
- [ ] Data safety y clasificación de contenido completos.
- [ ] Ficha con descripciones, ícono, gráfico y capturas.
- [ ] Prueba interna/cerrada con al menos 2 personas.
- [ ] Si es cuenta personal: 12 testers durante 14 días.
- [ ] Versión de producción enviada y aprobada.

---

## 10. Enlaces útiles

- Play Console: <https://play.google.com/console>
- Requisitos de API: <https://support.google.com/googleplay/android-developer/answer/11926878>
- Pruebas para cuentas personales: <https://support.google.com/googleplay/android-developer/answer/14151465>
- Eliminación de cuenta: <https://support.google.com/googleplay/android-developer/answer/13327111>
- Data safety: <https://support.google.com/googleplay/android-developer/answer/10787469>
- Firma de apps Flutter: <https://docs.flutter.dev/deployment/android#signing-the-app>
