# 019 · Registro de empresa y primeros pasos

**Estado:** Hecha (pedida por Erick el 2026-11-30: "que no se ocupe un seed") · **Apps:** Landing, Business, API · **Depende de:** 001, 009, 018

> **Actualizado por la spec 029:** el acceso (entrar, crear cuenta y recuperar contraseña) ahora vive en un solo modal de la landing. El registro de empresa (CA-1 a CA-3) ya no es una página: son los mismos dos pasos dentro del modal.

## Objetivo
Que cualquier empresa empiece a usar Sonder sola, desde la landing, sin que nadie cargue datos por ella: crea su cuenta, entra y una lista de primeros pasos la guía hasta su primera compra. El sistema arranca en producción solo con migraciones (sin seeders).

## Criterios de aceptación
**CA-1** Dado la landing, Cuando elijo "Soy empresa" o "Crear cuenta de empresa", Entonces veo un formulario con: nombre de la empresa, RFC (opcional), mi nombre, correo, contraseña y confirmación.
**CA-2** Dado datos válidos, Entonces se crea la empresa, un departamento "General" y mi usuario como `admin` y `buyer` (en una empresa nueva la misma persona configura y compra); entro directo a Business.
**CA-3** Dado un correo que ya tiene cuenta, Entonces 422 "Ya existe una cuenta con este correo. Inicia sesión." Dado un RFC con formato inválido, error en línea. Más de 5 intentos por minuto → 429.
**CA-4** Dado una base de datos recién migrada (sin seeders), Entonces existen los roles `admin`, `buyer` y `requester` y el registro funciona.
**CA-5** Dado que soy admin y mi empresa no ha terminado de configurarse, Entonces Inicio muestra "Primeros pasos" con: crear departamentos, invitar a tu equipo, agregar proveedores y crear tu primera solicitud; cada paso se marca solo al cumplirse y lleva a su pantalla. Se puede ocultar.
**CA-6** El login único (018) ofrece "¿Tu empresa aún no usa Sonder? Crea una cuenta".

## Reglas de negocio
- RN-1 El seeder de demostración queda solo para desarrollo; producción no lo necesita.
- RN-2 La empresa puede después quitar el rol `buyer` al admin si tiene comprador propio.

## Fuera de alcance
- Verificación de correo, planes de pago, varias empresas por cuenta desde el registro.
