# 016 · Editar y quitar proveedores

**Estado:** Hecha · **Apps:** Business · **Depende de:** 004, 010

## Objetivo
Que la empresa pueda corregir los datos de un proveedor que dio de alta y dejar de trabajar con un proveedor, sin romper el historial de cotizaciones y órdenes. Un proveedor es una cuenta compartida en Sonder (puede tener varios clientes), así que "eliminar" para una empresa significa **quitarlo de sus proveedores**, no borrar su cuenta.

## Historias de usuario
- Como comprador, quiero corregir el correo o teléfono de un proveedor que capturé mal, para que le llegue la invitación.
- Como admin, quiero quitar a un proveedor con el que ya no trabajamos, para que no aparezca al pedir cotizaciones.
- Como comprador, quiero volver a agregar a un proveedor que quitamos, sin capturarlo de nuevo.

## Criterios de aceptación
**CA-1** Dado un proveedor que mi empresa dio de alta (010) y que aún no activa su cuenta, Cuando elijo "Editar", Entonces puedo cambiar nombre comercial, razón social, RFC, contacto, correo, teléfono, ciudad y categorías. Si cambio el correo, el contacto se actualiza y se reenvía la invitación.
**CA-2** Dado un proveedor que ya activó su cuenta o que se registró solo, Entonces no puedo editar sus datos (los mantiene el proveedor); veo el aviso "Estos datos los actualiza el proveedor desde su portal."
**CA-3** Dado un proveedor de mi empresa, Cuando elijo "Quitar de mis proveedores" y confirmo, Entonces el vínculo pasa a `removed`: ya no aparece en "Mis proveedores" ni al crear solicitudes de cotización o compras directas, y se registra quién y cuándo.
**CA-4** Dado que el proveedor tiene una solicitud de cotización abierta o una orden de compra sin cerrar con mi empresa, Cuando intento quitarlo, Entonces 409 con el mensaje "Tiene {n} cotizaciones u órdenes en curso. Ciérralas o cancélalas antes de quitarlo."
**CA-5** Dado un proveedor quitado, Entonces su historial (cotizaciones, órdenes, recepciones) se conserva y sigue visible en esas pantallas.
**CA-6** Dado un proveedor quitado, Cuando lo busco en el directorio y elijo "Invitar de nuevo", Entonces no se capturan datos otra vez. Si tiene portal propio recibe una invitación normal; si no, vuelve a `active` (ver spec 067).
**CA-7** Dado un proveedor que mi empresa dio de alta, que nunca activó su cuenta y que no tiene ningún historial con nadie, Cuando lo quito, Entonces también se elimina su registro y su cuenta pendiente (fue un error de captura).
**CA-8** Solo `admin` y `buyer` editan o quitan (403 para `requester`). El proveedor recibe un aviso cuando una empresa lo quita.
**CA-9** Las casillas y opciones (checkbox y radio) de toda la app usan el diseño propio de Sonder: cuadro redondeado de 20 px, relleno azul con palomita al marcar, foco visible y tarjetas de opción con borde azul cuando están elegidas.

## Reglas de negocio
- RN-1 Nunca se borra un proveedor con historial; se quita el vínculo.
- RN-2 Editar solo aplica mientras el proveedor no administra su cuenta (CA-1/CA-2).

## UX
- En la tarjeta del proveedor: menú "⋯" con "Editar" (si aplica) y "Quitar de mis proveedores" (texto rojo).
- Confirmación en modal: "¿Quitar a {proveedor}? Ya no podrás pedirle cotizaciones. Su historial se conserva y puedes volver a agregarlo."
- Editar reutiliza el modal de "Agregar proveedor" con los datos cargados y botón "Guardar cambios".

## Fuera de alcance
- Que la empresa edite datos de un proveedor que ya administra su cuenta.
- Notas privadas o calificación del proveedor.

## Preguntas abiertas
- Ninguna.
