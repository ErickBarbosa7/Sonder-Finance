# 004 · Proveedores y vinculación

**Estado:** Borrador · **Apps:** Suppliers, Business · **Depende de:** 001

## Historias de usuario
- Como proveedor, quiero registrarme gratis y completar mi perfil.
- Como comprador, quiero buscar proveedores en el directorio e invitarlos.
- Como comprador, quiero invitar por correo a un proveedor no registrado.
- Como proveedor, quiero aceptar o rechazar la invitación de una empresa.

## Criterios de aceptación
**CA-1** Dado el registro público, Cuando completo cuenta (nombre, email, contraseña) y empresa (razón social, RFC, teléfono, dirección, categorías), Entonces mi cuenta queda activa y entro al dashboard.
**CA-2** Dado RFC con formato inválido, Entonces veo error en línea.
**CA-3** Dado el directorio en Business, Cuando busco por nombre o categoría, Entonces veo proveedores con datos básicos y si ya están vinculados.
**CA-4** Dado invito a un proveedor registrado, Entonces se crea `company_supplier` en `invited` y le llega notificación.
**CA-5** Dado invito a un email no registrado, Entonces recibe correo con enlace de registro y al registrarse ve la invitación.
**CA-6** Dado acepto la invitación, Entonces el vínculo pasa a `active` y la empresa puede invitarme a RFQs.
**CA-7** Dado proveedor no vinculado, Entonces no puede ser invitado a RFQs de esa empresa.

## Fuera de alcance
Verificación documental, catálogo, evaluaciones.
