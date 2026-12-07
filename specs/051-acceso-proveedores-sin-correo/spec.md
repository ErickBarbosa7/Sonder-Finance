# 051 · Acceso de proveedores sin depender del correo

**Estado:** Hecha (aprobada 2026-12-07) · **Apps:** API, Business, Suppliers · **Depende de:** 010, 023, 047

## Objetivo
Sonder no debe depender del correo para dar acceso a nadie. Hoy la persona de contacto de un proveedor queda como "Invitación pendiente" con una contraseña aleatoria que nadie conoce, y solo el enlace del correo la rescata. Se extiende 047: quien invita o administra entrega una contraseña temporal por su propio medio (WhatsApp, en persona, llamada) y la persona crea la suya al entrar. El correo deja de ser necesario en cualquier paso; el envío, si existe, es opcional y su falla nunca bloquea nada.

## Historias de usuario
- Como comprador o admin de una empresa, quiero asignar una contraseña temporal al contacto de un proveedor que registré, para que entre aunque no le llegue el correo.
- Como persona del equipo de un proveedor, quiero asignar una contraseña temporal a un compañero pendiente, para que entre sin depender del correo.
- Como persona invitada, quiero crear mi propia contraseña al entrar, para que solo yo la conozca.

## Criterios de aceptación
**CA-1** Dado un proveedor registrado por mi empresa (010) con el contacto pendiente, Cuando abro su tarjeta, Entonces veo "Invitación pendiente" y la acción "Asignar contraseña".
**CA-2** Dado ese proveedor, Cuando elijo "Asignar contraseña", Entonces veo una contraseña temporal generada (con "Copiar") o la escribo yo, y al confirmar la cuenta del contacto queda activa con esa contraseña.
**CA-3** Dado una persona pendiente del equipo de un proveedor (023), Cuando otra persona activa del mismo equipo elige "Asignar contraseña", Entonces ocurre lo mismo que en CA-2.
**CA-4** Dado una contraseña temporal asignada, Cuando la persona inicia sesión en Suppliers, Entonces antes de usar el portal debe crear su propia contraseña; no puede omitir el paso (mismo mecanismo `must_change_password` de 047).
**CA-5** Dado que la contraseña se muestra a quien la asigna, Entonces se muestra una sola vez y no se guarda en texto plano ni en logs; solo se guarda su hash.
**CA-6** Dado una contraseña asignada, Entonces cualquier token de invitación anterior deja de servir y las sesiones previas de esa persona se cierran.
**CA-7** Dado una persona que ya activó su cuenta, Cuando uso "Asignar contraseña", Entonces la acción se llama "Restablecer contraseña" y sigue CA-13.
**CA-8** Dado un proveedor "Sin acceso al portal" (012), Entonces no hay contacto y la acción no aparece.
**CA-9** Dado un proveedor que no registró mi empresa, o de otra empresa, Cuando intento la acción, Entonces 404; dado un rol sin permiso, 403.
**CA-10** Dado que se asigna una contraseña, Entonces queda registro de quién y cuándo (sin la contraseña).
**CA-11** Dado el alta de un proveedor (010) o la invitación de una persona (009, 023), Cuando guardo, Entonces puedo elegir "Entregar contraseña ahora": la cuenta queda activa con una contraseña temporal que veo una sola vez, y no se envía correo.
**CA-12** Dado que el envío de correo falla o no está configurado, Cuando uso cualquiera de estas acciones, Entonces la acción se completa igual y no veo error de correo.
**CA-13** Dado una persona que ya activó su cuenta y perdió el acceso, Cuando quien administra **su mismo equipo** (admin de la empresa, o persona activa del equipo del proveedor) elige "Restablecer contraseña", Entonces se genera una temporal que debe cambiar al entrar, y se cierran sus sesiones. La empresa **no** puede restablecer a un proveedor que ya activó su cuenta (CA-9). Esto reemplaza 047 · CA-6.

## Reglas de negocio
- RN-1 "Pendiente" = `email_verified_at` nulo (igual que 010, 023 y 047).
- RN-2 Empresa: solo `admin` y `buyer`, y solo para proveedores con `onboarded_by_company_id` igual a la empresa activa (el mismo alcance que "Reenviar invitación" de 010). Proveedor: cualquier persona activa del equipo, como ya pueden invitar en 023.
- RN-3 La contraseña temporal cumple la misma política que el registro (031) y marca `must_change_password = true`.
- RN-4 Asignar contraseña marca el correo como verificado: quien la asigna responde por la identidad.
- RN-5 Reutiliza la lógica de 047 (`ManageCompanyMember::assignPassword`); no se duplica. Se extrae a una pieza compartida si hace falta.
- RN-6 Nada hardcodeado: política de contraseña y textos salen de las reglas existentes (031) y de configuración.
- RN-8 "Restablecer contraseña" (CA-13) solo dentro del mismo equipo, no se aplica a uno mismo, y siempre fuerza el cambio al entrar para que quien restablece no conozca la contraseña definitiva.
- RN-9 Esto cambia 047 · CA-6 (409 en cuentas activas) y 010 · RN-4.
- RN-7 Cambia 010 · RN-4 ("la invitación siempre va por correo"): el correo sigue existiendo, pero ya no es el único camino.

## UX
- Business · Proveedores: en la tarjeta con "Invitación pendiente", botón "Asignar contraseña" junto a "Reenviar invitación".
- Suppliers · Equipo: en cada persona pendiente, botón "Asignar contraseña".
- Modal "Asignar contraseña": contraseña generada, botón "Copiar", opción "Escribir otra", aviso "Se muestra una sola vez. La persona deberá cambiarla al entrar." (mismo componente que 047).
- Suppliers · primer inicio de sesión: pantalla "Crea tu contraseña" antes de entrar (hoy existe solo en Business y Landing).
- Errores y éxito por toast; botones con estado de carga.

## Fuera de alcance
- Arreglar el envío de correo (Brevo): se resuelve aparte; esta spec no lo requiere.
- Que quien asigna conozca la contraseña definitiva.
- Quitar "Olvidé mi contraseña" o el correo de invitación: se conservan como opciones.
- Invitaciones masivas.

## Preguntas abiertas
- Un proveedor activo sin acceso y sin otra persona en su equipo no tiene salida sin correo: se resolverá con soporte o cuando exista correo. Decidido: no se amplía (2026-12-07).
