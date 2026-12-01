# 029 · Acceso único en el modal de la landing

**Estado:** Aprobada (diseño aprobado por Erick) · **Apps:** Landing, Business, Suppliers · **Depende de:** 001, 004, 011, 018, 019, 025 · **Entregable:** 2 (Sonder Proveedores)

## Objetivo
Hoy hay dos diseños de acceso: el modal de la landing y las pantallas propias de Business y Suppliers, más páginas aparte para crear cuenta. Que todo el acceso (entrar, crear cuenta y recuperar contraseña) viva en un solo modal de la landing, sin mandar a otra ventana, con textos que cualquiera entienda.

Esta spec reemplaza lo de 011 (pantallas de acceso de cada app), el login por página de 025 CA-6 y CA-7, y el registro por página de 004 CA-1 y 019. Lo demás de esas specs sigue igual.

## Historias de usuario
- Como persona nueva, quiero crear mi cuenta sin salir de donde estoy y sin entender términos internos.
- Como usuario, quiero un solo lugar y un solo diseño para entrar, sea empresa o proveedor.

## Criterios de aceptación
**CA-1** Dado la landing, Cuando toco "Iniciar sesión" o "Crear cuenta", Entonces se abre el mismo modal sobre la página, sin cambiar de ventana. Las dos acciones son pestañas del mismo modal.
**CA-2** Dado "Crear cuenta", Entonces pregunta qué tipo de cuenta es con dos opciones: "Soy una empresa y quiero comprar" y "Soy un proveedor y quiero vender", con el tipo ya marcado si venías de un acceso concreto. "Iniciar sesión" no pregunta el tipo: es un solo formulario para todos, y la cuenta decide a qué app entra.
**CA-3** Dado "Crear cuenta" como empresa, Entonces el modal conserva los dos pasos, la barra de progreso, la fuerza de contraseña y la validación en línea de la spec 019, y al terminar entra a Business.
**CA-4** Dado "Crear cuenta" como proveedor, Entonces el modal pide en pasos tu cuenta y los datos de tu negocio (nombre comercial, RFC, razón social, contacto, ciudad y qué vendes), con las reglas de la spec 004, y al terminar entra a Suppliers.
**CA-5** Dado "¿Olvidaste tu contraseña?", Entonces el modal pasa a un paso para pedir el enlace y vuelve a "Iniciar sesión" con un enlace claro. El enlace del correo (`/restablecer?token=…`) abre el modal ya en el paso de nueva contraseña.
**CA-6** Dado Business o Suppliers sin sesión, Entonces mandan a la landing con el modal abierto en el tipo correcto, y tras entrar vuelven a la página que se pidió (`volver`). Las rutas `/login`, `/recuperar`, `/restablecer` y `/registro` de cada app redirigen a la landing conservando sus parámetros. Los enlaces de correos ya enviados siguen funcionando.
**CA-7** Dado los textos del modal, Entonces no hay términos internos ni ambiguos. En vez de "Proveedor nuevo" dice "¿Aún no tienes cuenta? Crea tu cuenta de proveedor"; en vez de "Soy empresa" y "Soy proveedor" dice las frases de CA-2; cada título dice qué va a pasar ("Entra a tu cuenta", "Crea tu cuenta de empresa").
**CA-8** Dado el modal en cualquier paso, Entonces funciona a 390 px (ocupa toda la pantalla y se desplaza) y a 1440 px, en claro y oscuro, con foco atrapado, cierre con Escape y WCAG 2.2 AA.
**CA-9** Dado `/entrar#token=…&volver=…`, Entonces el traspaso de sesión funciona igual que antes. Las rutas `/iniciar-sesion` y `/crear-cuenta` de la landing siguen existiendo y abren el modal en la pestaña correspondiente.
**CA-10** Dado el repositorio, Entonces ya no existen las pantallas de login, recuperar, restablecer ni registro de Business y Suppliers, ni las páginas completas de login y crear cuenta de la landing. Cada CA tiene al menos una prueba.

## Reglas de negocio
- RN-1 No cambian endpoints, contraseñas, roles ni el traspaso de sesión.
- RN-2 `volver` solo acepta rutas internas de la app destino (sin `//`).
- RN-3 El token nunca viaja en la query, solo en el fragmento.

## UX
- Pestañas "Iniciar sesión" y "Crear cuenta" arriba, con subrayado; el selector de tipo aparece solo al crear cuenta.
- Sin etiquetas decorativas ni mayúsculas espaciadas: marca "Sonder" arriba, título, una frase y el formulario.
- Mismo tono visual Alpine Sage del modal actual.
- Registro de proveedor en 3 pasos cortos para que quepa bien en el modal.

## Fuera de alcance
- Inicio de sesión con Google u otros proveedores.
- Cambiar la API, los correos o el diseño del resto de la landing.

## Preguntas abiertas
- Ninguna.
