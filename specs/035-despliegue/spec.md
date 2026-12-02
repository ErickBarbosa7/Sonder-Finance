# 035 · Despliegue a producción

**Estado:** Aprobada · **Apps:** API, Landing, Business, Suppliers, Mobile · **Depende de:** 000, 018, 029

## Objetivo
Dejar Sonder listo para publicarse y usarse sin intervención técnica: configuración de producción, guía de despliegue y lista de verificación. No incluye subir nada sin tu orden.

## Dónde se sube
| Pieza | Plataforma |
|-------|-----------|
| API Laravel | Render, servicio web con Docker |
| Base de datos | PostgreSQL administrado de Render |
| Landing, Business, Suppliers | Netlify, tres sitios |
| Correo real | Brevo, por SMTP |
| Mobile | APK firmado para instalar (sin tienda) |

## Criterios de aceptación
**CA-1** Dado el repo, cuando se construye la imagen de producción de la API, entonces arranca sin `artisan serve` de desarrollo, con dependencias sin `dev`, caché de configuración, rutas y vistas, y corre las migraciones al iniciar.
**CA-2** Dado producción, cuando arranca la API, entonces no ejecuta seeders ni datos de demostración.
**CA-3** Dado cada app web, cuando se construye en producción, entonces usa las URLs de producción (API, landing, Business, Suppliers) tomadas de un solo archivo de entorno por app, sin tocar `localhost`.
**CA-4** Dado cada sitio de Netlify, cuando se abre una ruta interna o se recarga, entonces responde la app (redirección a `index.html`).
**CA-5** Dado un navegador en un dominio de las apps, cuando llama a la API, entonces la API acepta solo esos orígenes (CORS) y rechaza otros.
**CA-6** Dado el correo, cuando se envía una invitación o recuperación, entonces sale por Brevo y el enlace apunta a la URL pública correcta.
**CA-7** Dado el repositorio, cuando se revisa, entonces no hay llaves, contraseñas ni `.env` reales; solo `.env.example` con todas las variables de producción documentadas.
**CA-8** Dado un APK de la app móvil, cuando se compila, entonces apunta a la API de producción mediante `--dart-define=API_URL`.
**CA-9** Existe `docs/07-despliegue.md` con pasos, variables, orden de despliegue, respaldos y reversa, y una lista de verificación posterior al despliegue.

## Reglas de negocio
- RN-1 Producción corre solo migraciones, nunca seeders (requisito de Erick).
- RN-2 Los secretos viven en las variables de la plataforma, no en el repo.
- RN-3 HTTPS en todas las URLs públicas.
- RN-4 Se despliega desde `main` con tag semántico; antes, PR de `develop` a `main`.
- RN-5 Ninguna acción sobre servicios externos (crear cuentas, servicios, dominios o enviar correos reales) sin que Erick la autorice.

## UX
No cambia la interfaz.

## Fuera de alcance
- Dominio propio y certificados manuales (los da la plataforma).
- Publicación en tiendas de aplicaciones.
- CI/CD automático (puede ser una spec posterior).
- Monitoreo y alertas.

## Preguntas abiertas
- Nombre de los sitios y del servicio (definen las URLs finales).
