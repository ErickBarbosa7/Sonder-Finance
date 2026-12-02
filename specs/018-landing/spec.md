# 018 · Landing pública

**Estado:** Hecha · **Apps:** Landing (nueva) · **Depende de:** 001, 004

> El rediseño visual de esta pantalla está en `specs/020-rediseno-acceso-landing`. El comportamiento de esta spec no cambia.

## Objetivo
Una página pública que explique Sonder en un minuto a dos públicos —empresas que compran y proveedores que venden— y los lleve a entrar o registrarse. Sin eslóganes vacíos: mostrar cómo funciona con el producto real.

## Historias de usuario
- Como dueño de una empresa, quiero entender qué resuelve Sonder y cómo funciona, para decidir si lo uso.
- Como proveedor, quiero saber qué gano al estar en Sonder y registrarme gratis.
- Como usuario que ya tiene cuenta, quiero llegar a mi login en un clic.

## Criterios de aceptación
**CA-1** Dado `/`, Entonces arriba veo "Sonder" (wordmark), una frase descriptiva y dos acciones: "Soy empresa" y "Soy proveedor"; en la barra superior, "Iniciar sesión" con las dos opciones (Empresas, Proveedores).
**CA-2** Hay una sección "Cómo funciona" con el camino de una compra en 5 pasos (pedir, autorizar, cotizar, comparar y elegir, recibir), cada uno con quién lo hace.
**CA-3** Hay una sección que muestra el comparador (imagen o maqueta fiel del producto) con 3 puntos clave: la más barata en una frase, barras de precio y entrega, y "Sonder no elige por ti".
**CA-4** Hay una sección para empresas y otra para proveedores con sus beneficios concretos y su botón: empresas → login de Business; proveedores → `/registro` de Suppliers.
**CA-5** Hay una sección de preguntas frecuentes (mín. 5): costo para proveedores, si el proveedor necesita cuenta, roles, seguridad de datos, en qué dispositivos funciona.
**CA-6** Responsive (móvil primero), modo claro y oscuro según el sistema, accesible (WCAG 2.2 AA), carga rápida (página estática ligera, LCP < 2.5 s).
**CA-7** Textos en español, neutrales a cualquier giro de empresa (no solo construcción).
**CA-8** Login único (pedido por Erick el 2026-11-30): `/iniciar-sesion` en la landing es el único login. Empresas entran a Business y proveedores a Suppliers según su cuenta. El `/login` de cada app redirige a la landing conservando `volver` y `expirada`. La sesión pasa a la app en el fragmento `#token=…` de `/entrar`, que se borra del historial al llegar; `volver` solo acepta rutas internas.

## UX
- Mismo lenguaje visual que la app (tokens de `sonder.css`, Inter, azul marino y azul), pero con más aire y tipografía grande.
- Secciones: barra superior → hero → cómo funciona → comparador → para empresas / para proveedores → preguntas → pie (contacto, enlaces de acceso).
- Ilustraciones: capturas/maquetas del propio producto, no imágenes genéricas.

## Técnica
- Nuevo proyecto Angular `landing` en `apps/web`, reutilizando los tokens de `ui`. Página estática (sin backend).
- La API acepta `client: "web"` en `/auth/login` (cualquier tipo de cuenta).
- Despliegue en Netlify (`apps/web/netlify.toml`) o Render como sitio estático. Las URLs de Business y Suppliers viven en `projects/landing/src/environments/environment.ts`.

## Fuera de alcance
- Precios y pagos, blog, formulario de contacto con backend, analítica.

## Preguntas abiertas
- Ninguna. Sin dominio propio por ahora (Netlify/Render) y sin correo de contacto en el pie (decidido por Erick el 2026-11-30).
