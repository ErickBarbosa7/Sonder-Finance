# 047 · Acceso de usuarios sin depender del correo

**Estado:** Hecha (aprobada 2026-12-06) · **Apps:** Business, API, Landing · **Depende de:** 009, 010, 017

## Objetivo
El correo de invitación no siempre llega (spam, error de dedo, caída del proveedor de correo). Hoy el admin no puede corregirlo ni reenviarlo, y la persona queda sin acceso. El admin debe poder dar acceso sin depender del correo: asigna una contraseña temporal y se la entrega por el medio que prefiera; el reenvío por correo se conserva como opción.

## Historias de usuario
- Como admin, quiero asignar una contraseña temporal a una persona pendiente, para que entre aunque no le llegue el correo.
- Como persona invitada, quiero cambiar la contraseña temporal al entrar, para que solo yo la conozca.
- Como admin, quiero reenviar la invitación o corregir el correo, para los casos en que sí quiero usar correo.

## Criterios de aceptación
**CA-1** Dado la lista de usuarios, Entonces quien aún no activó su cuenta muestra "Invitación pendiente".
**CA-2** Dado una persona pendiente, Cuando el admin elige "Asignar contraseña", Entonces ve una contraseña temporal generada (con "Copiar") o la escribe él, y al confirmar la cuenta queda activa con esa contraseña.
**CA-3** Dado una contraseña temporal asignada, Cuando la persona inicia sesión, Entonces antes de usar la app debe crear su propia contraseña; no puede omitir el paso.
**CA-4** Dado que la contraseña temporal se muestra al admin, Entonces se muestra una sola vez y no se guarda en texto plano ni en logs; solo se guarda su hash.
**CA-5** Dado una contraseña asignada por el admin, Entonces cualquier token o enlace de invitación anterior deja de servir y las sesiones previas de esa persona se cierran.
**CA-6** Dado una persona que ya activó su cuenta por su cuenta, Cuando el admin intenta asignarle contraseña, Entonces 409 "Esta persona ya tiene acceso." (para eso existe "Olvidé mi contraseña"). *Ajustado por spec 053 · CA-13: el admin puede restablecerla dentro de su empresa.*
**CA-7** Dado una persona pendiente, Cuando el admin pulsa "Reenviar invitación", Entonces se envía el correo `InvitedToCompany` con token nuevo y aparece "Reenviamos la invitación a {correo}."; un segundo reenvío dentro de 1 minuto da 429.
**CA-8** Dado una persona pendiente, Cuando el admin corrige su correo, Entonces se guarda; si el correo ya pertenece a otra cuenta, 422 "Este correo ya tiene una cuenta en Sonder."
**CA-9** Dado un usuario que no es admin, Entonces no ve estas acciones y la API responde 403; dado una persona de otra empresa, 404.
**CA-10** Dado que el admin asigna contraseña, Entonces queda registro de quién y cuándo (sin la contraseña).
**CA-11** Dado una cuenta con contraseña temporal, Cuando intenta usar cualquier ruta de empresa, Entonces la API responde 403 "Crea tu contraseña para continuar." (solo `/auth/me`, `/auth/logout` y `/auth/change-password` responden).
**CA-12** Dado un solicitante (solo `requester`) con contraseña temporal, Cuando inicia sesión en la landing, Entonces entra primero a Business para crear su contraseña y después va a la app móvil; en la app móvil, el inicio de sesión con contraseña temporal responde 403 "Primero crea tu contraseña entrando a Sonder desde la web." *Reemplazado por spec 054: el móvil ya permite crear la contraseña.*

## Reglas de negocio
- RN-1 "Pendiente" = `email_verified_at` nulo (igual que 023).
- RN-2 Solo `admin` asigna contraseña, reenvía o corrige correo; el filtro por `company_id` se hace en el backend.
- RN-3 La contraseña temporal cumple la misma política que el registro (031) y se marca con `must_change_password = true`; el admin sigue sin poder iniciar sesión como esa persona de forma encubierta porque al cambiarla deja de conocerla.
- RN-4 Esto cambia 010 · RN-3 ("nunca se envía contraseña por correo"): la contraseña **no** viaja por correo; la entrega el admin por su propio medio.
- RN-5 Asignar contraseña marca el correo como verificado (`email_verified_at`), porque el admin responde por la identidad.
- RN-6 Reenvío máximo 1 por minuto por persona. No se puede cambiar el correo de quien ya activó.
- RN-7 Nada hardcodeado: política de contraseña y textos salen de las reglas existentes (031) y de configuración.

## UX
- Business · Configuración › Usuarios: en cada fila pendiente, botón "Asignar contraseña" (primario) y menú ⋯ con "Reenviar invitación" y "Corregir correo".
- Modal "Asignar contraseña": contraseña temporal generada, botón "Copiar", opción "Escribir otra", aviso "Se muestra una sola vez. La persona deberá cambiarla al entrar."
- Primer inicio de sesión: pantalla "Crea tu contraseña" antes de entrar.
- Errores y éxito por toast; botones con estado de carga.

## Fuera de alcance
- Que el admin conozca la contraseña definitiva de nadie.
- Invitaciones masivas o por CSV.
- Cambiar el proveedor de correo o el diseño del correo.
- Equipo de Suppliers (023): mismo patrón, spec aparte si se quiere.

## Preguntas abiertas
- ¿Aplicar lo mismo al equipo de Suppliers (023) y a proveedores dados de alta (010)? Por ahora fuera de alcance.
