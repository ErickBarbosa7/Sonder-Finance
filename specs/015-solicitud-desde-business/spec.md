# 015 · Solicitud creada desde Business

**Estado:** Hecha · **Apps:** Business · **Depende de:** 002, 003, 009

## Objetivo
Que compras (o el admin) pueda registrar una solicitud de compra en Business cuando alguien se la pide por fuera de la app (en persona, por teléfono, por correo), sin obligar a esa persona a usar el celular. La solicitud sigue el flujo normal: aprobación del admin, cotización y orden de compra.

## Historias de usuario
- Como comprador, quiero capturar una solicitud que me pidieron en persona, para cotizarla sin esperar a que la creen en la app.
- Como admin, quiero saber quién la pidió en realidad y quién la capturó, para aprobar con contexto.

## Criterios de aceptación
**CA-1** Dado que soy `buyer` o `admin`, Cuando entro a Business → Solicitudes, Entonces veo el botón "+ Nueva solicitud" que abre un formulario con: título, artículos (descripción, cantidad, unidad, precio estimado opcional), prioridad, fecha en que se necesita, justificación opcional y "¿Quién lo pidió?".
**CA-2** Dado "¿Quién lo pidió?", Entonces puedo elegir a un usuario activo de la empresa o escribir un nombre libre (ej. "Gerente de cocina, por teléfono"). Si no lo lleno, se asume que lo pido yo.
**CA-3** Dado que guardo, Entonces la solicitud queda `pending` con folio `SOL-#####`, el solicitante es la persona elegida (o el texto libre) y el detalle muestra "Capturada por {mi nombre}". Se notifica a los admin igual que en 002 (nunca a quien la capturó si es admin).
**CA-4** Dado una solicitud capturada por un `buyer`, Entonces solo un `admin` puede aprobarla, rechazarla o pedir cambios (Opción A, decidida por Erick el 2026-11-30).
**CA-5** Dado una solicitud capturada por un admin, Entonces otro admin activo debe decidirla; si es el único admin activo de la empresa, puede aprobarla él mismo y el historial muestra "Aprobada por el mismo admin que la capturó (único administrador)".
**CA-6** Dado que el solicitante elegido es un usuario, Entonces él la ve en su app móvil y recibe las notificaciones de avance como si la hubiera creado.
**CA-7** Dado un `requester`, Entonces no ve el botón y la API rechaza capturar a nombre de otro (403).
**CA-8** Validaciones iguales a 002: al menos un artículo, cantidad > 0, fecha no pasada; errores en línea.

## Reglas de negocio
- RN-1 Se guarda `created_by_id` (quien capturó) aparte de `requester_id` y `requester_name` (texto libre, cuando no es usuario).
- RN-2 La regla "nadie aprueba lo que pidió" (003) aplica al solicitante y también a quien capturó, salvo la excepción de CA-5.

## UX
- Formulario en página completa (`/solicitudes/nueva`) de una columna; tabla de artículos con "+ Agregar artículo" y total estimado en vivo.
- "¿Quién lo pidió?": buscador de usuarios con opción "Escribir otro nombre".
- Ayuda "¿Cómo funciona?" de la pantalla (014).

## Fuera de alcance
- Adjuntos y borradores (siguen fuera, como en 002).
- Saltar la aprobación por monto (opción C, descartada por ahora).

## Preguntas abiertas
- Ninguna.
