# 004 · Proveedores y vinculación

**Estado:** Hecha · **Apps:** Suppliers, Business · **Depende de:** 001

> **Actualizado por la spec 029:** el acceso (entrar, crear cuenta y recuperar contraseña) ahora vive en un solo modal de la landing. El registro público de proveedor (CA-1) ahora se hace en el modal, en tres pasos.

## Historias de usuario
- Como proveedor, quiero registrarme gratis y completar mi perfil.
- Como comprador, quiero buscar proveedores en el directorio e invitarlos.
- Como proveedor, quiero aceptar o rechazar la invitación de una empresa.

## Criterios de aceptación
**CA-1** Dado el registro público, Cuando completo cuenta (nombre, email, contraseña) y empresa (razón social, RFC, teléfono, dirección, categorías), Entonces mi cuenta queda activa y entro al dashboard.
**CA-2** Dado RFC con formato inválido, Entonces veo error en línea.
**CA-3** Dado el directorio en Business, Cuando busco por nombre o categoría, Entonces veo proveedores con datos básicos y si ya están vinculados.
**CA-4** Dado invito a un proveedor registrado, Entonces se crea `company_supplier` en `invited` y le llega notificación.
**CA-6** Dado acepto la invitación, Entonces el vínculo pasa a `active` y la empresa puede invitarme a RFQs.
**CA-7** Dado proveedor no vinculado, Entonces no puede ser invitado a RFQs de esa empresa. _(se valida en spec 005 al crear la RFQ)_

## Reglas de negocio
- RN-1 RFC único por proveedor (12 o 13 caracteres).
- RN-2 Solo admin o buyer pueden invitar proveedores.
- RN-3 Una empresa puede volver a invitar a un proveedor que rechazó.
- RN-4 El directorio muestra datos básicos (nombre, categorías, ciudad); contacto completo solo con vínculo activo.

## Fuera de alcance
Invitar por correo a proveedores sin cuenta (recortado 2026-11-30), verificación documental, catálogo, evaluaciones.
