# 037 · Menú y rutas de Business por rol

**Estado:** Aprobada (2026-12-02) · **Apps:** business · **Depende de:** 009

## Objetivo
Que cada persona vea en Business solo lo que su rol le permite (spec 009). Hoy el menú muestra las 11 secciones a todos; un solicitante ve Cotizaciones, Usuarios, etc., y al entrar la API le responde 403.

## Acceso por sección
| Sección | admin | buyer | requester |
|---------|:-----:|:-----:|:---------:|
| Inicio, Solicitudes, Configuración | ✓ | ✓ | ✓ |
| Aprobaciones | ✓ | | |
| Cotizaciones, Órdenes de compra, Recepciones, Proveedores | ✓ | ✓ | |
| Mi empresa, Usuarios, Departamentos | ✓ | | |

Con varios roles se suman los accesos.

## Criterios de aceptación
**CA-1** Dado un `requester`, Entonces el menú solo muestra Inicio, Solicitudes y Configuración.
**CA-2** Dado un `buyer`, Entonces el menú muestra además Cotizaciones, Órdenes de compra, Recepciones y Proveedores, y no muestra Aprobaciones ni Administración (salvo Configuración).
**CA-3** Dado un `admin`, Entonces el menú muestra todas las secciones.
**CA-4** Dado un grupo del menú sin secciones visibles, Entonces el grupo no aparece.
**CA-5** Dado un usuario sin acceso a una sección, Cuando abre su URL directo, Entonces vuelve a `/inicio`.

## Reglas
- RN-1 La tabla de acceso vive en un solo archivo (`core/access.ts`) y la usan el menú y las rutas.
- RN-2 El backend sigue siendo la autoridad (403); esto es solo la interfaz.

## Fuera de alcance
- Cambios en la API o en Mobile.
- Roles personalizados.
