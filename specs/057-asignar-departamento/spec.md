# 057 · Asignar o cambiar el departamento de un usuario

**Estado:** Aprobada (2026-12-07, a petición de Erick) · **Apps:** Business · **Depende de:** 009, 017, 047

## Objetivo
Al invitar a alguien se puede dejar "Sin departamento" con la nota "Puedes asignarlo después", pero la pantalla Usuarios no ofrecía forma de hacerlo. El admin debe poder asignar o cambiar el departamento de cualquier persona de su empresa.

## Criterios de aceptación
**CA-1** Dado Configuración › Usuarios, cuando el admin abre el menú ⋯ de una fila, entonces ve "Cambiar departamento".
**CA-2** Dado "Cambiar departamento", cuando se abre, entonces muestra un selector con los departamentos de la empresa y "Sin departamento", con el actual elegido.
**CA-3** Dado un departamento elegido, cuando se guarda, entonces la fila muestra el nuevo departamento y aparece "Departamento actualizado para {nombre}.".
**CA-4** Dado "Sin departamento", cuando se guarda, entonces la persona queda sin departamento.
**CA-5** Dado el propio usuario del admin, cuando abre su menú ⋯, entonces ve "Cambiar departamento" pero no "Restablecer contraseña", "Reenviar invitación", "Corregir correo" ni "Desactivar" (spec 053 · RN-8).
**CA-6** Dado una persona de otra empresa o un departamento de otra empresa, entonces la API responde 404/422 (el filtro por `company_id` ya existe).
**CA-7** Dado un usuario que no es admin, entonces no ve la pantalla ni la acción, y la API responde 403.
**CA-8** Dado el texto "Puedes asignarlo después" del formulario de invitación, entonces ahora es verdad.

## Reglas de negocio
- RN-1 La API no cambia: `PATCH /users/{id}` ya acepta `department_id` (nulo permitido).
- RN-2 Los nombres de departamentos salen de la API; nada hardcodeado.
- RN-3 Solo `admin` cambia departamentos (access `/usuarios`).

## UX
- Modal "Cambiar departamento" con descripción "Para {nombre}.", selector, "Cancelar" y "Guardar".
- El menú ⋯ aparece en todas las filas; las acciones sobre la cuenta se ocultan en la propia.
