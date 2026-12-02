# 028 · Conexión entre empresas y proveedores en ambos sentidos

**Estado:** Aprobada · **Apps:** Suppliers, Business, API · **Depende de:** 004, 010, 016, 017 · **Entregable:** 2 (Sonder Proveedores)

## Objetivo
Hoy solo la empresa puede dar el primer paso (004: invita a un proveedor del directorio). Que el proveedor también pueda darse a conocer y pedir conexión a una empresa, y que la empresa decida, sin abrir datos operativos a nadie que no esté vinculado.

## Historias de usuario
- Como proveedor, quiero encontrar empresas que buscan proveedores y pedirles conexión, para conseguir nuevos clientes.
- Como empresa, quiero recibir solicitudes de proveedores y aceptarlas o rechazarlas, para ampliar mi red sin salir a buscar.
- Como empresa, quiero decidir si aparezco o no ante los proveedores, para no recibir solicitudes que no quiero.

## Criterios de aceptación
**CA-1** Dado una empresa, Cuando activa "Visible para proveedores" en Configuración y escribe qué compra (categorías y una descripción corta), Entonces aparece en el directorio de empresas. Por defecto está apagado y ninguna empresa aparece sin que un admin lo active.
**CA-2** Dado el panel de Proveedores, Cuando abro "Empresas" y la pestaña "Descubrir", Entonces busco empresas visibles por nombre, ciudad o categoría y veo solo: nombre, ciudad, categorías que compra, descripción y si ya estoy vinculado o tengo una solicitud pendiente.
**CA-3** Dado una empresa visible, Cuando le envío una solicitud de conexión con un mensaje de hasta 300 caracteres, Entonces queda pendiente, la empresa recibe una notificación y yo la veo en "Enviadas".
**CA-4** Dado el panel de Empresas, Cuando entro a Proveedores, Entonces veo "Solicitudes de proveedores" con contador, el perfil básico y el mensaje de cada proveedor, y puedo Aceptar o Rechazar.
**CA-5** Dado acepto la solicitud, Entonces el vínculo queda `active` (igual que si el proveedor hubiera aceptado una invitación de 004), el proveedor recibe notificación y la empresa ya puede invitarlo a solicitudes de cotización.
**CA-6** Dado rechazo la solicitud, Entonces el proveedor ve "No aceptada" sin motivo y no puede volver a enviarla a esa empresa en 30 días.
**CA-7** Dado ya existe un vínculo, una invitación de la empresa o una solicitud pendiente entre ambos, Entonces no se puede crear otra solicitud (una sola abierta por pareja). Si la empresa ya había invitado al proveedor, el proveedor ve la invitación de 004 en lugar de poder solicitar.
**CA-8** Dado cualquier pantalla de esta spec, Entonces la empresa nunca ve datos de otros proveedores, ni el proveedor datos operativos de empresas (solicitudes, presupuestos, otras cotizaciones) antes de estar vinculados; prueba de aislamiento en ambos sentidos.

## Reglas de negocio
- RN-1 Solo un admin activa o apaga la visibilidad de la empresa. Un admin o un comprador acepta o rechaza solicitudes (decidido por Erick).
- RN-2 Una solicitud pendiente por pareja empresa-proveedor; se puede cancelar antes de que la respondan.
- RN-3 Limitar a 10 solicitudes pendientes por proveedor para evitar spam.
- RN-4 Aceptar crea el mismo vínculo `company_supplier` que 004; el origen (`company` o `supplier`) se guarda para el historial.
- RN-5 El directorio de empresas nunca muestra RFC, razón social, dirección, usuarios ni cifras.

## UX
- Suppliers, menú Relación, "Empresas": pestañas Mis clientes, Invitaciones recibidas, Descubrir, Enviadas.
- Business, Proveedores: pestaña "Solicitudes" con contador; mismo patrón de lista y filtros de la plantilla 026.
- Estados con etiqueta y color: Pendiente, Aceptada, No aceptada, Cancelada.

## Fuera de alcance
- Invitar por correo a quien no tiene cuenta (recortado en 004).
- Mensajería o chat entre las partes.
- Calificaciones, reseñas y verificación documental (fuera del MVP).
- Recomendaciones automáticas de empresas o proveedores.

## Decisiones
- El comprador también acepta o rechaza solicitudes.
- El plazo de 30 días para reenviar tras un rechazo es adecuado.
- Las empresas aparecen apagadas por defecto: solo salen en el directorio si un admin activa "Visible para proveedores".

## Preguntas abiertas
- Ninguna.
