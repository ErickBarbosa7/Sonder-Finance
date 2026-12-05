# 042 · Estilo del panel y recorrido de apartados

**Estado:** Hecha · **Apps:** API, Business, Suppliers, UI · **Depende de:** 014, 037

## Objetivo
1. Quitar del panel web (Empresas y Proveedores) los adornos que lo hacen ver genérico o "hecho por IA" y dejar un estilo sobrio y propio.
2. Animar a cada persona a conocer todos los apartados del menú: un punto rojo marca los que aún no visita y un contador discreto indica cuántos faltan. Lo visitado se guarda en el servidor, por usuario y por panel.

## Historias de usuario
- Como usuario de una empresa o de un proveedor, quiero un panel limpio y sobrio, para trabajar sin distracciones.
- Como usuario nuevo, quiero ver qué apartados no he revisado, para conocer todo lo que ofrece Sonder.
- Como usuario que cambia de computadora, quiero que mi avance se conserve, para no ver avisos de apartados que ya revisé.

## Criterios de aceptación
**Estilo**
**CA-1** Dado el menú lateral, cuando se muestra, entonces la identificación del panel ya no es una tarjeta con fondo de color, ícono en recuadro y etiqueta «PANEL DE» en mayúsculas; se muestra como texto sobrio junto a la marca (p. ej. `sonder.` y debajo «Empresas» / «Proveedores» en gris).
**CA-2** Dado el menú lateral, cuando se muestran los títulos de grupo, entonces usan texto normal en gris (sin mayúsculas forzadas ni espaciado de letras ancho).
**CA-3** Dado el buscador de la barra superior, cuando se muestra, entonces no aparece el atajo `⌘K` si no hay un atajo de teclado funcionando.
**CA-4** Dado el panel de ayuda, cuando se abre, entonces no usa degradados, desenfoque de fondo ni ícono decorativo en recuadro; conserva título, pasos y botón de cierre.
**CA-5** Dado el menú de usuario, cuando muestra la empresa, entonces la etiqueta no usa mayúsculas forzadas.

**Recorrido de apartados**
**CA-6** Dado un usuario autenticado, cuando consulta `GET /api/v1/me/visited-sections?panel=business|suppliers`, entonces recibe solo sus rutas visitadas en ese panel.
**CA-7** Dado un usuario autenticado, cuando envía `POST /api/v1/me/visited-sections` con `{panel, path}`, entonces se registra la visita una sola vez (idempotente) y responde 204.
**CA-8** Dado un `path` que no pertenece a la lista de apartados del panel, cuando se envía, entonces la API responde 422.
**CA-9** Dado un apartado del menú que el usuario no ha visitado, cuando se muestra el menú, entonces aparece un punto rojo junto al nombre con texto accesible «sin revisar».
**CA-10** Dado que el usuario abre un apartado, cuando la ruta carga, entonces el punto desaparece de inmediato y la visita se guarda en el servidor.
**CA-11** Dado que faltan apartados por visitar, cuando se muestra el menú, entonces arriba de la navegación aparece «Te faltan N de M apartados» con una barra de progreso delgada; al llegar a 0 la línea desaparece.
**CA-12** Dado un usuario sin acceso a un apartado por su rol, cuando se calcula el contador, entonces ese apartado no cuenta.
**CA-13** Dado que la API falla al consultar visitas, cuando se muestra el menú, entonces no aparecen puntos ni contador (no se bloquea la navegación).

## Reglas de negocio
- RN-1 Las visitas pertenecen al usuario (`user_id`) y al panel (`business` o `suppliers`); no dependen de la empresa activa.
- RN-2 La lista permitida de rutas por panel vive en el backend (config) y coincide con el menú del frontend.
- RN-3 Una visita no se borra; si se agrega un apartado nuevo al menú, aparece con punto para todos.
- RN-4 El punto rojo solo indica "no visitado"; no se usa para alertas ni pendientes de trabajo.

## Modelo de datos
Tabla `user_visited_sections`: `id`, `user_id` (FK users, cascade), `panel` (string 20), `path` (string 100), `created_at`. Índice único (`user_id`, `panel`, `path`).

## UX
- Marca: `sonder.` y debajo, en texto pequeño gris, el nombre del panel. Sin tarjeta.
- Punto: 8 px, rojo (`red-500`), alineado a la derecha del nombre; si el apartado tiene contador numérico, el punto va antes del número.
- Contador: una línea de texto `text-xs text-slate-500` + barra de 4 px gris con relleno azul primario.
- Microcopy: «Te faltan 6 de 11 apartados».

## Fuera de alcance
- Recorrido guiado paso a paso (tooltips encadenados).
- Recompensas o insignias por completar.
- Reiniciar el avance desde la interfaz.
- App móvil.

## Preguntas abiertas
- Ninguna.
