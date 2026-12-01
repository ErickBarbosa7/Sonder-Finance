# 001 · Autenticación, empresas y usuarios

**Estado:** Hecha · **Apps:** todas · **Depende de:** 000

## Objetivo
Que cada tipo de usuario entre a su app y opere solo dentro de su empresa (o su perfil de proveedor).

## Historias de usuario
- Como administrador, quiero registrar mi empresa, para empezar a usar Sonder.
- Como administrador, quiero invitar usuarios y asignar roles y departamento.
- Como empleado, quiero iniciar sesión en la app móvil y recuperar mi contraseña.
- Como administrador, quiero crear departamentos.

## Criterios de aceptación
**CA-1** Dado credenciales válidas, Cuando inicio sesión, Entonces recibo token y `GET /auth/me` devuelve mis empresas y roles.
**CA-2** Dado 5 intentos fallidos en 1 minuto, Cuando intento otra vez, Entonces recibo 429 con mensaje claro.
**CA-3** Dado usuario de tipo `supplier`, Cuando intenta entrar a Business o Mobile, Entonces ve "Esta cuenta es de proveedor. Entra en Sonder Suppliers".
**CA-4** Dado un admin, Cuando invita a un correo, Entonces el invitado recibe un enlace para definir contraseña y queda con rol y departamento asignados.
**CA-5** Dado usuario de empresa A, Cuando solicita cualquier recurso de empresa B, Entonces recibe 404.
**CA-6** Dado olvidé mi contraseña, Cuando solicito recuperación, Entonces recibo correo con enlace válido 60 min.

## Reglas de negocio
- RN-1 Registro público de empresa crea al primer usuario como `admin`. (Para la demo puede ser vía seeder.)
- RN-2 Roles: admin, buyer, requester (spec 009). Varios por usuario.
- RN-3 Solo admin gestiona usuarios y departamentos.

## UX
Login centrado, logo, email + contraseña con mostrar/ocultar, "¿Olvidaste tu contraseña?". Error genérico "Correo o contraseña incorrectos". Móvil: recordar sesión.

## Fuera de alcance
SSO, 2FA, usuario en varias empresas desde móvil.
