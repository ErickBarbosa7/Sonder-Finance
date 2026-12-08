# 063 · Tema cálido y limpieza de "Volver a ver las ayudas"

**Estado:** Aprobada · **Apps:** business, suppliers (librería `ui`), api · **Depende de:** 051 (preferencias), 017 (ayudas)

## Objetivo
Dar una opción de tema con fondo ligeramente amarillo (papel cálido) para quien pasa muchas horas en Sonder y quiere cansar menos la vista. Quitar la opción "Volver a ver las ayudas", que hoy aporta poco y está duplicada.

## Historias de usuario
- Como usuario que trabaja muchas horas en Sonder, quiero un tema de tonos cálidos, para cansar menos la vista.
- Como usuario, quiero una configuración sin opciones confusas, para encontrar rápido lo que busco.

## Criterios de aceptación
**CA-1** Dado que estoy en Configuración → Tema, cuando veo las opciones, entonces aparece "Cálido" junto a Claro, Oscuro e Igual que mi sistema, con su vista previa.

**CA-2** Dado que elijo "Cálido", cuando se aplica, entonces el fondo de página, las tarjetas, los menús y los campos usan tonos crema/amarillo suave. El texto mantiene contraste AA (≥ 4.5:1) y el azul de marca sigue siendo el color primario.

**CA-3** Dado que elegí "Cálido", cuando recargo la página o entro desde otro navegador, entonces el tema se conserva: se guarda en el API (`theme = warm`) y se aplica antes de pintar, sin parpadeo blanco.

**CA-4** Dado que el API recibe `theme = warm`, cuando se valida, entonces lo acepta. Cualquier otro valor desconocido sigue respondiendo 422.

**CA-5** Dado que uso la app móvil con `theme = warm` guardado, cuando abre, entonces se muestra en tema claro y no falla.

**CA-6** Dado que abro Configuración o el menú de usuario, cuando busco "Volver a ver las ayudas", entonces la opción ya no aparece. El botón "¿Cómo funciona?" de cada pantalla sigue abriendo su ayuda siempre.

## Reglas de negocio
- RN-1: Los colores del tema cálido viven solo como tokens en `sonder.css` (`html.warm { … }`), igual que `html.dark`. No hay colores sueltos en componentes.
- RN-2: "Cálido" es un tema claro. No se combina con oscuro ni con "Igual que mi sistema".
- RN-3: Restablecer configuración regresa al tema por defecto (Claro), como hoy.

## UX
- Tarjeta nueva en el selector de tema: "Cálido", con vista previa crema y barra azul. Ayuda corta: "Tonos suaves para descansar la vista".
- Paleta propuesta (ajustable al revisar contraste): fondo `#fbf6e9`, superficie `#fffaf0`, bordes `#eadfc4`, texto `#2b2a26`.
- Por qué quitar "Volver a ver las ayudas": hoy solo vuelve a poner el punto de "nuevo" en el botón "¿Cómo funciona?". Ese botón siempre está visible y siempre abre la ayuda, así que reiniciar no da acceso a nada nuevo. Además está repetido en Configuración y en el menú de usuario.

## Fuera de alcance
- Tema cálido en la app móvil (solo debe tolerar el valor; ver CA-5).
- Filtro de luz azul por horario o ajuste automático.
- Tema cálido en la landing.

