# 067 · Volver a invitar a un proveedor quitado

**Estado:** Aprobada (Erick, 2026-12-07) · **Apps:** API, Business · **Depende de:** 016, 028

## Objetivo
Hoy, si una empresa quita a un proveedor y luego lo vuelve a invitar, el vínculo regresa directo a activo (016 · CA-6): al proveedor no le llega invitación ni aviso, y la empresa ya puede pedirle cotizaciones sin que él lo sepa. Que el proveedor decida si vuelve.

Esta spec reemplaza 016 · CA-6 para proveedores con portal propio.

## Criterios de aceptación
**CA-1** Dado un proveedor con portal propio que la empresa quitó, Cuando la empresa lo invita de nuevo, Entonces el vínculo pasa a `invited`, se limpian `removed_by` y `removed_at`, el proveedor recibe el aviso "{empresa} quiere trabajar contigo en Sonder" (en la app y por correo) y lo ve en Clientes, pestaña Invitaciones, donde puede aceptar o rechazar.
**CA-2** Dado un proveedor sin portal propio (lo captura y maneja la empresa), Cuando la empresa lo invita de nuevo, Entonces vuelve directo a `active`, como en 016 · CA-6, porque no hay nadie que responda.
**CA-3** Dado la tarjeta de un proveedor quitado en Business, Entonces el botón dice "Invitar de nuevo".

## Reglas de negocio
- RN-1 Hasta que el proveedor acepte, la empresa no puede pedirle cotizaciones (mismas reglas de `invited`).

## Fuera de alcance
- Cambiar la espera de 30 días cuando es el proveedor quien pide conexión (028 · CA-6).
