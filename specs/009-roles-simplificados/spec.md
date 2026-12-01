# 009 · Roles simplificados

**Estado:** Hecha · **Apps:** todas · **Depende de:** 001, 003

## Objetivo
Reducir los roles de empresa de 5 a 3 (`admin`, `buyer`, `requester`) para que Sonder sea fácil de entender y configurar en empresas chicas, sin perder el control de gasto (quien pide no se aprueba a sí mismo). El proveedor sigue siendo un tipo de cuenta aparte.

## Historias de usuario
- Como admin, quiero configurar la empresa y aprobar solicitudes con un solo rol, para no repartir permisos que en mi empresa tiene la misma persona.
- Como comprador, quiero cotizar, comparar, emitir órdenes y registrar recepciones, para cerrar la compra completa.
- Como solicitante, quiero pedir material y dar seguimiento, sin ver lo que no me toca.

## Roles
| Rol | Etiqueta | Puede |
|-----|----------|-------|
| `admin` | Administrador | Gestionar usuarios, departamentos, empresa y proveedores; aprobar, rechazar o pedir cambios en solicitudes; ver todo |
| `buyer` | Comprador | Ver solicitudes aprobadas; crear RFQ, comparar y adjudicar; emitir OC; registrar recepciones; invitar proveedores |
| `requester` | Solicitante | Crear y ver sus solicitudes (Mobile) |

Un usuario puede tener varios roles (ej. admin + buyer en empresa chica).

## Criterios de aceptación
**CA-1** Dado el catálogo de roles, Entonces solo existen `admin`, `buyer` y `requester`; la API rechaza (422) asignar `owner` o `approver`.
**CA-2** Dado una migración sobre datos existentes, Entonces `owner` y `approver` pasan a `admin` (sin duplicar si ya era admin) y ningún usuario pierde acceso.
**CA-3** Dado una solicitud `pending`, Cuando un `admin` decide, Entonces aplica (aprobar / rechazar / pedir cambios); Cuando lo intenta un `buyer` o `requester` sin rol admin, Entonces 403.
**CA-4** Dado un admin que también es el solicitante, Cuando intenta aprobar su propia solicitud, Entonces 403 (regla de 003 se mantiene).
**CA-5** Dado que se intenta quitar el rol `admin` o desactivar al último admin activo de la empresa, Entonces 422 "La empresa necesita al menos un administrador."
**CA-6** Dado un `buyer`, Entonces puede crear RFQ, adjudicar, emitir OC y registrar recepciones; un `requester` recibe 403 en esas acciones.
**CA-7** Dado el seed demo, Entonces la empresa principal tiene `admin@sonder.test` (admin), `compras@sonder.test` (buyer) y `empleado@sonder.test` (requester), todos con contraseña `password`.
**CA-8** Dado las pantallas de usuarios (Business) y perfil (Mobile), Entonces solo muestran los 3 roles con su etiqueta en español.

## Reglas de negocio
- RN-1 El registro de una empresa crea a su primer usuario como `admin`.
- RN-2 Notificaciones de "solicitud enviada" van a los `admin` (antes approver/owner).
- RN-3 Recepción la registra el `buyer` (recepción desde Mobile queda para una spec posterior).
- RN-4 Se actualizan `docs/00-vision.md` y las specs 001, 003–007 donde nombran `owner` o `approver`.

## UX
- Selector de roles en Usuarios: 3 casillas con descripción corta de cada rol.
- Mensaje al intentar quitar el último admin: "La empresa necesita al menos un administrador."

## Fuera de alcance
- Permisos configurables por usuario o roles personalizados.
- Montos límite de aprobación por rol.

## Preguntas abiertas
- Ninguna.
