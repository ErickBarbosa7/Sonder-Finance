# 033 · Perfil de empresa en modo lectura

**Estado:** Aprobada · **Apps:** Business · **Depende de:** 017, 028, 031

## Objetivo
Que "Mi empresa" se vea primero como un perfil limpio de solo lectura, y que quien pueda cambiarlo elija editar con un botón. Evita cambios por accidente y se ve menos cargado que un formulario.

## Historias de usuario
- Como persona de la empresa, quiero ver los datos de mi empresa sin campos abiertos, para leerlos con calma.
- Como administrador, quiero un botón "Editar" que abra el formulario, para cambiar los datos solo cuando lo decido.

## Criterios de aceptación
**CA-1** Dado "Mi empresa", cuando se abre, entonces se muestran los datos como texto (etiqueta y valor) sin campos de formulario: nombre comercial, razón social, RFC, teléfono, ciudad, dirección, visibilidad en el directorio, qué compras y descripción.
**CA-2** Dado un dato vacío, cuando se muestra, entonces aparece "—" o "Sin registrar", no un espacio en blanco.
**CA-3** Dado un administrador, cuando ve el perfil, entonces hay un botón "Editar" en cada tarjeta o uno general arriba. Quien no es administrador no lo ve y mantiene el aviso "Solo un administrador puede cambiar estos datos."
**CA-4** Dado un administrador, cuando pulsa "Editar", entonces el contenido se convierte en formulario en el mismo lugar, con las validaciones de la spec 031, y aparecen "Guardar cambios" y "Cancelar".
**CA-5** Dado el formulario abierto, cuando pulsa "Cancelar", entonces vuelve a lectura y los cambios sin guardar se descartan.
**CA-6** Dado el formulario abierto, cuando guarda con éxito, entonces vuelve a lectura con los datos nuevos y se muestra el aviso de guardado. Si falla, sigue en edición con los errores.
**CA-7** Dado el formulario abierto con cambios, cuando intenta salir de la pantalla, entonces se conserva el comportamiento actual (sin pérdida silenciosa si ya existe aviso; si no existe, no se agrega).
**CA-8** Dado el modo lectura, cuando se ve a 390 px y 1440 px en claro y oscuro, entonces no hay desbordes y la información se lee en una columna en móvil.

## Reglas de negocio
- RN-1 Solo el rol administrador puede editar (igual que hoy).
- RN-2 Los datos y las reglas de validación no cambian; solo cambia la presentación.
- RN-3 El RFC y la dirección se muestran aquí porque es la propia empresa; la nota de qué ven los proveedores se mantiene.
- RN-4 La visibilidad en el directorio se muestra como estado ("Visible" o "No visible") y se cambia en modo edición.

## UX
- Tarjeta "Datos de la empresa" y tarjeta "Visible para proveedores", cada una con su botón "Editar" alineado a la derecha del título.
- Lectura: lista de definiciones, 2 columnas en pantalla ancha y 1 en móvil.
- Edición: el formulario actual; botones "Cancelar" (secundario) y "Guardar cambios" (primario).
- Texto en español (México).

## Fuera de alcance
- Perfil del proveedor en la web de Suppliers.
- Cambios en la API o en las validaciones.
- Subir logotipo o imágenes.

## Preguntas abiertas
- Resuelta: un botón "Editar" por tarjeta.
