# Tasks · 040 Publicación en Google Play

- [x] T1 Mobile: `applicationId`/`namespace` `com.sonder.platform`, mover `MainActivity`, label «Sonder» e `INTERNET` (CA-1).
- [x] T2 Mobile: firma de release con `key.properties`, `key.properties.example` y `.gitignore` (CA-2, CA-3).
- [x] T3 Mobile: ícono legacy + adaptive con la imagen de marca (CA-4).
- [x] T4 Mobile: verificar AAB de release con `API_URL` de producción e `INTERNET` (CA-5). AAB generado y verificado; librerías sin símbolos de depuración.
- [x] T5 Mobile: Perfil con «Política de privacidad» y «Eliminar mi cuenta» (`url_launcher`) (CA-6).
- [x] T6 API: migración, modelo, endpoint público y correo de solicitud de borrado (CA-8).
- [x] T7 Landing: rutas y páginas `/privacidad` y `/eliminar-cuenta`, enlaces en el pie (CA-7, CA-8).
- [x] T8 Docs: `docs/como-levantar-el-proyecto.md` (CA-10).
- [x] T9 Docs: `docs/08-publicacion-play-store.md` (CA-9).
- [x] T10 Docs: actualizar `README.md`, `docs/07-despliegue.md` y `specs/README.md`.
- [x] T11 Verificación: `flutter analyze`, `flutter test`, `pest`, `pint --test`, `phpstan`, `ng build landing` (CA-11). `phpstan` reporta 14 errores preexistentes ajenos a la spec 040.
- [x] T12 Web: enlace «Eliminar mi cuenta» en Configuración de Business y Suppliers (`SdSettingsPage`) y prueba (CA-12).
- [ ] T13 Manual (Erick): crear cuenta de Play, generar/respaldar keystore, subir AAB a prueba cerrada.
