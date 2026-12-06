# 050 · Seeder de demostración para probar en producción

**Estado:** Aprobada · **Apps:** API, docs · **Depende de:** 000–045

## Objetivo
Poblar la base de datos de producción (la que consumen los sitios de Netlify) con un conjunto pequeño, realista y reproducible de empresas, proveedores y solicitudes, para demostrar el flujo completo de Sonder sin capturar datos a mano. Se ejecuta solo por decisión explícita de Erick, mediante un comando protegido.

## Historias de usuario
- Como Erick, quiero sembrar datos realistas en la BD de producción, para probar la app ya desplegada en Netlify.
- Como empresa demo, quiero entrar a Business y ver solicitudes, cotizaciones y órdenes, para mostrar el flujo de compras.
- Como proveedor demo, quiero entrar a Suppliers y ver RFQs, cotizaciones y órdenes, para mostrar el portal del proveedor.
- Como solicitante demo, quiero entrar a la app y enviar solicitudes, para mostrar el flujo del empleado.

## Perfiles y cuentas (una sola contraseña por siembra)

| Perfil | Correo | Contexto | Rol |
|--------|--------|----------|-----|
| Empresa | `admin@demo.sonder.mx` | Constructora del Bajío | admin |
| Empresa | `compras@demo.sonder.mx` | Constructora del Bajío | buyer |
| Solicitante (app) | `solicita@demo.sonder.mx` | Constructora del Bajío | requester |
| Segunda empresa | `admin.hotel@demo.sonder.mx` | Hotel Sierra Azul | admin |
| Segunda empresa | `compras.hotel@demo.sonder.mx` | Hotel Sierra Azul | buyer |
| Segunda empresa | `recepcion@demo.sonder.mx` | Hotel Sierra Azul | requester |
| Proveedor | `proveedor@demo.sonder.mx` | Aceros del Centro | dueño de cuenta |
| Proveedor | `ventas@demo.sonder.mx` | Cementos y Agregados León | dueño de cuenta |
| Proveedor | `blancos@demo.sonder.mx` | Blancos del Centro | dueño de cuenta |
| Proveedor | `amenidades@demo.sonder.mx` | Amenidades Premium | dueño de cuenta |
| Proveedor | `lux@demo.sonder.mx` | Papelería Lux | dueño de cuenta |

## Criterios de aceptación
**CA-1** Dado el API, cuando ejecuto `php artisan sonder:demo-seed`, entonces siembra los datos y al final imprime una tabla con los correos y la contraseña.
**CA-2** Dado `APP_ENV=production`, cuando ejecuto el comando sin `DEMO_SEED_ENABLED=true` ni `--force`, entonces se aborta con un mensaje claro y no escribe nada.
**CA-3** Dado que ya existen datos demo, cuando ejecuto el comando sin `--fresh`, entonces se aborta avisando que ya existen; con `--fresh`, entonces borra solo los registros demo y los vuelve a crear sin duplicar.
**CA-4** Dado el comando, cuando se ejecuta, entonces no se envía ningún correo real (mailer falsificado) pero las notificaciones in-app quedan creadas.
**CA-5** Dado el seed, entonces existen las cuentas de la tabla de perfiles, con la contraseña de esa siembra, verificadas y con el rol correcto por empresa.
**CA-6** Dado el seed, entonces existen 2 empresas y 8 proveedores con nombres, RFC, ciudad y categorías realistas; los vínculos empresa–proveedor incluyen `active`, `invited` y un proveedor sin portal.
**CA-7** Dado el seed, entonces existen 12 solicitudes que cubren `pending`, `approved`, `in_sourcing`, `ordered`, `completed`, `rejected` y `cancelled`.
**CA-8** Dado el seed, entonces existen 3 RFQs (2 abiertas con 2–3 cotizaciones cada una y 1 cerrada), y el comparador muestra que la más barata no es la más rápida.
**CA-9** Dado el seed, entonces existen 6 órdenes que cubren `issued`, `accepted`, `in_progress`, `delivered` y `closed`, con al menos una recepción parcial.
**CA-10** Dado el seed, cada perfil tiene notificaciones in-app coherentes con sus solicitudes, RFQs u órdenes.
**CA-11** Dado el seed, entonces los datos son deterministas y las fechas se calculan relativas a hoy (no quedan vencidas ni en el pasado lejano).
**CA-12** Dado `composer install --no-dev`, cuando corre el comando, entonces funciona: no usa factories ni `fake()`.
**CA-13** Dado `docs/07-despliegue.md`, entonces explica cómo sembrar, el flag de seguridad y cómo borrar los datos demo (`--fresh` o instrucción de limpieza).
**CA-14** Dado PostgreSQL, cuando corre el comando en Render, entonces termina sin error y los sitios de Netlify muestran los datos.

## Reglas de negocio
- RN-1 El seeder no se registra en `DatabaseSeeder` ni corre solo en el deploy.
- RN-2 Identifica lo demo por RFC y correos fijos; `--fresh` solo borra eso.
- RN-3 No modifica el modelo de datos ni agrega columnas.
- RN-4 Correos en dominio reservado `@demo.sonder.mx`; nunca buzones reales.
- RN-5 La contraseña demo no está en el repositorio: se lee de `DEMO_SEED_PASSWORD` o, si no existe, se genera al azar en cada siembra. Se imprime una sola vez al final.
- RN-7 Con `APP_ENV=production`, `--force` pide confirmación; en ejecuciones sin terminal se usa `DEMO_SEED_ENABLED=true`.
- RN-8 Sin shell (Render free): `DEMO_SEED_ON_BOOT=true` siembra una vez al arrancar, solo si también están `DEMO_SEED_ENABLED=true` y `DEMO_SEED_PASSWORD`; usa `--hide-password` para no escribir la clave en los logs. Se apaga después de sembrar.
- RN-6 Siembra con las acciones del dominio para respetar estados e historial.

## UX
- Salida del comando con progreso por bloques (roles, empresas, proveedores, solicitudes, RFQs, órdenes).
- Aviso destacado cuando se salta la protección con `--force`.
- Tabla final de accesos y recordatorio de limpiar con `--fresh`.

## Fuera de alcance
- Sembrar automáticamente en cada despliegue.
- Datos de clientes reales.
- Cambios de esquema o panel para administrar los datos demo.
- Gestión de correos reales o invitaciones por correo.

## Preguntas abiertas
- Ninguna.
