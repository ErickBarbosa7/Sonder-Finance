# 049 · Selector de fechas reutilizable

**Estado:** Aprobada · **Apps:** Business, Suppliers, UI · **Depende de:** 004, 005, 044

## Objetivo
Reemplazar el calendario nativo del navegador (`<input type="date">`), que no se puede estilizar, por un selector propio en la librería `ui`. Debe verse igual en todas las apps, ser accesible y reutilizable en cualquier campo de fecha.

## Historias de usuario
- Como comprador, quiero elegir la fecha requerida y la vigencia de una cotización en un calendario claro, para no equivocarme de día.
- Como usuario de listas, quiero filtrar por rango de fechas con el mismo calendario, para tener una experiencia consistente.
- Como desarrollador, quiero un solo componente de fecha, para no repetir lógica ni estilos.

## Criterios de aceptación
**CA-1** Dado un campo de fecha, cuando se pulsa, entonces se abre un calendario con la cuadrícula del mes, días de la semana en español (México), semana iniciando en lunes y flechas para cambiar de mes.
**CA-2** Dado el calendario abierto, cuando se muestra, entonces el día de hoy está marcado y el día elegido está resaltado con el color primario del tema.
**CA-3** Dado un campo con `min` o `max`, cuando se abre el calendario, entonces los días fuera del rango están deshabilitados y no se pueden elegir.
**CA-4** Dado el calendario abierto, cuando se elige un día, entonces el calendario se cierra y el campo muestra la fecha en formato legible (ej. "6 dic 2026").
**CA-5** Dado un campo con valor, cuando se lee o escribe por formulario, entonces el valor es una cadena `YYYY-MM-DD` o vacío, igual que el input nativo.
**CA-6** Dado un campo opcional con valor, cuando se pulsa "Borrar", entonces queda vacío.
**CA-7** Dado el calendario abierto, cuando se usa el teclado, entonces las flechas mueven el día, `Enter` elige, `Esc` cierra y devuelve el foco al campo.
**CA-8** Dado el calendario abierto, cuando se hace clic fuera, entonces se cierra sin cambiar el valor.
**CA-9** Dado un campo deshabilitado o con error, cuando se muestra, entonces se ve igual que el resto de controles (`sdInput`) en esos estados.
**CA-10** Dado el calendario, cuando se ve a 390 px y 1440 px en claro y oscuro, entonces no hay desbordes ni se corta fuera de la pantalla.
**CA-11** Dado el código, cuando se revisa, entonces no queda ningún `<input type="date">` en las apps; todos los campos de fecha usan el componente.
**CA-12** Dado el filtro desde/hasta de las listas, cuando se elige una fecha, entonces el límite del otro campo impide un rango invertido, como hoy.

## Reglas de negocio
- RN-1 El valor sigue siendo `YYYY-MM-DD`; la API y las validaciones no cambian.
- RN-2 Los nombres de meses y días vienen de la localización `es-MX`, no de listas escritas a mano.
- RN-3 Solo se usan tokens existentes del tema (`sonder.css`).
- RN-4 Se lee `YYYY-MM-DD` sin desfase por zona horaria, igual que `ui/src/lib/format`.

## UX
- Campo con ícono de calendario a la derecha; popup bajo el campo, tarjeta con borde y sombra del tema.
- Encabezado con mes y año y flechas anterior/siguiente.
- Pie con atajos "Hoy" y "Borrar".
- API: `<sd-date-picker [min] [max] [placeholder] [label]>` compatible con `ngModel` y formularios reactivos.

## Campos a migrar
- Business: `new-request-page.ts` (fecha requerida), `capture-quote-modal.ts` (vigencia).
- Suppliers: `rfq-page.ts` (vigencia).
- UI: `list-controls.ts` (filtro desde y hasta).

## Fuera de alcance
- Selector de hora o de fecha y hora.
- Selección de rangos en un solo calendario.
- Cambios en la API o en las validaciones de fechas.

## Preguntas abiertas
- Ninguna.
