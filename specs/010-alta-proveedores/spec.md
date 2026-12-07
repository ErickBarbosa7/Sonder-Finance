# 010 · Alta de proveedores por la empresa

**Estado:** Hecha · **Apps:** Business, Suppliers · **Depende de:** 004, 009

## Objetivo
Que la empresa dé de alta a sus proveedores de siempre y los invite por correo, en lugar de esperar a que se registren solos. Así una RFQ puede armarse con proveedores reales desde el primer día. El registro público (004) se conserva para proveedores nuevos.

## Historias de usuario
- Como comprador o admin, quiero dar de alta a un proveedor con sus datos básicos y su correo, para invitarlo a cotizar sin depender de que se registre.
- Como proveedor invitado, quiero crear mi contraseña desde el correo y encontrar mis datos ya llenos, para empezar a cotizar en un minuto.

## Criterios de aceptación
**CA-1** Dado que soy `admin` o `buyer`, Cuando doy de alta un proveedor con razón social, RFC, correo de contacto, nombre de contacto y categorías (teléfono y ciudad opcionales), Entonces se crea el proveedor con una cuenta pendiente de activar, el vínculo con mi empresa queda `active` y se envía el correo de invitación.
**CA-2** Dado que el RFC ya existe en Sonder, Cuando intento darlo de alta, Entonces no se duplica: la API responde 422 con "Este proveedor ya está en Sonder. Invítalo desde el directorio." (se usa el flujo de 004).
**CA-3** Dado que el correo ya pertenece a otra cuenta, Entonces 422 con mensaje claro.
**CA-4** Dado el correo de invitación, Cuando el proveedor abre el enlace y crea su contraseña, Entonces su cuenta queda activa, entra a Suppliers y ve su perfil con los datos que capturó la empresa (puede editarlos).
**CA-5** Dado un enlace vencido (60 min, igual que restablecer contraseña) o ya usado, Entonces ve "Este enlace ya no es válido" y puede pedir uno nuevo desde "¿Olvidaste tu contraseña?".
**CA-6** Dado un proveedor dado de alta que aún no activa su cuenta, Entonces la empresa ya puede invitarlo a RFQs y él ve la invitación en cuanto entra. En el directorio de Business aparece con etiqueta "Invitación pendiente" y acción "Reenviar invitación".
**CA-7** Dado que soy `requester`, Entonces no puedo dar de alta proveedores (403).
**CA-8** Dado que otra empresa busca en el directorio, Entonces ve al proveedor dado de alta igual que a cualquier otro (datos básicos, RN-4 de 004).

## Reglas de negocio
- RN-1 Un proveedor dado de alta por una empresa es el mismo `Supplier` que uno registrado por su cuenta: un solo RFC en todo Sonder.
- RN-2 El vínculo nace `active` porque la empresa ya trabaja con él; el proveedor puede terminarlo después (fuera de alcance de esta spec).
- RN-3 La cuenta del contacto se crea con contraseña aleatoria y token de restablecimiento; nunca se envía una contraseña por correo. (Spec 047: el admin puede además asignar una contraseña temporal sin correo.)
- RN-4 Reenviar invitación genera un token nuevo; máximo 1 envío por minuto por proveedor. Spec 051: el correo ya no es el único camino; la empresa puede asignar una contraseña temporal al contacto pendiente.

## UX
- Business · Proveedores: botón primario "+ Agregar proveedor" abre un modal de una columna (Razón social, RFC, Contacto, Correo, Teléfono, Ciudad, Categorías). Botón "Agregar e invitar".
- Éxito: toast "Agregamos a {proveedor} y le enviamos la invitación a {correo}."
- Correo: asunto "{Empresa} te invitó a cotizar en Sonder"; botón "Crear mi contraseña".
- Suppliers · `/activar?token=…&email=…`: pantalla con nombre de la empresa que invita, campos contraseña y confirmación, botón "Activar mi cuenta".

## Fuera de alcance
- Importar proveedores desde Excel/CSV.
- Que el proveedor termine el vínculo.
- Verificación documental del RFC.

## Preguntas abiertas
- Ninguna.
