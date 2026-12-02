# 034 · Perfil del proveedor en modo lectura

**Estado:** Aprobada · **Apps:** Suppliers · **Depende de:** 004, 031, 033

## Objetivo
Que "Perfil de empresa" del proveedor se vea primero como un perfil limpio de solo lectura, y que se edite con un botón. Mismo patrón que Business (spec 033).

## Historias de usuario
- Como persona del equipo del proveedor, quiero ver los datos de mi empresa sin campos abiertos, para leerlos con calma.
- Como persona del equipo, quiero un botón "Editar" que abra el formulario, para cambiar los datos solo cuando lo decido.

## Criterios de aceptación
**CA-1** Dado "Perfil de empresa", cuando se abre, entonces se muestran los datos como texto (etiqueta y valor) sin campos de formulario: nombre comercial, razón social, RFC, correo, teléfono, ciudad, dirección, categorías y descripción.
**CA-2** Dado un dato vacío, cuando se muestra, entonces aparece "Sin registrar".
**CA-3** Dado el perfil en lectura, cuando se ve, entonces hay un botón "Editar" visible para cualquier persona activa del equipo.
**CA-4** Dado "Editar", cuando se pulsa, entonces el contenido pasa a formulario en el mismo lugar, con las validaciones de la spec 031, y aparecen "Guardar cambios" y "Cancelar".
**CA-5** Dado el formulario abierto, cuando se pulsa "Cancelar", entonces vuelve a lectura y lo escrito se descarta.
**CA-6** Dado el formulario abierto, cuando se guarda con éxito, entonces vuelve a lectura con los datos nuevos y el aviso "Perfil actualizado." Si falla, sigue en edición con los errores.
**CA-7** Dado 390 px y 1440 px, en claro y oscuro, cuando se ve el perfil, entonces no hay desbordes y en móvil se lee en una columna.
**CA-8** El registro de proveedor en la landing sigue usando el formulario directo, sin cambios.

## Reglas de negocio
- RN-1 Los proveedores no tienen roles: cualquier persona activa del equipo puede editar (igual que hoy).
- RN-2 Los datos, las validaciones y la API no cambian; solo cambia la presentación.
- RN-3 Se conserva el texto de ayuda actual: lo que aparece en el directorio y que el contacto completo solo lo ven los clientes.
- RN-4 Las categorías se muestran con su nombre, no con su valor interno.

## UX
- Una tarjeta con botón "Editar" alineado a la derecha del título.
- Lectura: lista de definiciones, 2 columnas en pantalla ancha y 1 en móvil.
- Edición: `app-company-fields` actual; botones "Cancelar" (secundario) y "Guardar cambios" (primario).
- Texto en español (México).

## Fuera de alcance
- `company-fields.ts` y el registro de proveedor.
- Cambios en la API o en las validaciones.
- Logotipo o imágenes.

## Preguntas abiertas
- Ninguna.
