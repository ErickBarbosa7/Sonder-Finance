# 031 · Validación de campos

**Estado:** Aprobada · **Apps:** Business, Suppliers, Landing, Mobile, API · **Depende de:** 001, 004, 019

## Objetivo
Que todos los formularios limiten el largo de lo que se escribe y acepten solo el tipo de dato correcto (teléfono solo números, nombres sin dígitos, montos numéricos). La API es la fuente de verdad; la interfaz evita el error antes de enviar.

## Historias de usuario
- Como persona usuaria, quiero que el campo de teléfono no deje escribir letras, para no cometer errores.
- Como persona usuaria, quiero ver cuántos caracteres me quedan, para no perder texto al guardar.
- Como equipo, queremos las mismas reglas en web, mobile y API, para que ningún dato inválido llegue a la base.

## Criterios de aceptación
**CA-1** Dado un campo de teléfono, cuando la persona escribe, entonces solo acepta dígitos y no pasa de 10; pegar texto con letras o espacios lo limpia. La API rechaza con 422 lo que no sea `^[0-9]{10}$`.
**CA-2** Dado cualquier campo de texto de los formularios, cuando se escribe, entonces tiene `maxlength` igual al límite de la API (RN-4) y los campos largos muestran contador.
**CA-3** Dado un nombre de persona o de contacto, cuando contiene dígitos o símbolos no permitidos, entonces la interfaz lo bloquea y la API responde 422.
**CA-4** Dado el RFC, cuando se escribe, entonces se pasa a mayúsculas, acepta solo letras, dígitos y `&`, y exige 12 o 13 caracteres con patrón SAT; la API lo valida igual.
**CA-5** Dado un monto o cantidad, cuando se escribe, entonces solo acepta números, máximo 2 decimales en dinero, mayor que 0 y por debajo del tope de RN-5.
**CA-6** Dado un valor inválido, cuando se envía, entonces se muestra mensaje en español bajo el campo y no se llama a la API (web y mobile).
**CA-7** Los datos ya guardados con teléfono en otro formato siguen visibles; al editarlos se pide el formato nuevo.

## Reglas de negocio
- RN-1 Teléfono: 10 dígitos, sin lada, espacios, guiones ni `+`.
- RN-2 Nombre de persona: letras (con acentos y ñ), espacios, punto, apóstrofo y guion. Sin dígitos.
- RN-3 RFC: `^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$`.
- RN-4 Límites de largo (los que ya tiene la API se conservan): correo 160 · nombre de persona 120 · razón social 200 · nombre de empresa 160 · título 160 · dirección 255 · ciudad 80 · términos de pago 120 · descripción de partida 200 · notas de partida 200 · unidad 20 · descripción de directorio 300 · mensaje y nota de entrega 300 · comentario y motivo 1000 · justificación 2000 · búsqueda 100.
- RN-5 Cantidad máx. 9,999,999 y precio unitario máx. 99,999,999, ambos > 0.
- RN-6 La API valida siempre; la interfaz no sustituye la validación del servidor.
- RN-7 Centralizar: una regla compartida en API (Rules), directiva y validadores en `ui` (web) y un helper en mobile. No repetir regex por pantalla.

## UX
- Campo teléfono: teclado numérico (`inputmode="numeric"`), placeholder `10 dígitos`.
- Contador `n/máx` en textarea y campos de más de 120.
- Mensajes: "Escribe 10 dígitos.", "Solo letras y espacios.", "RFC no válido.", "Máximo N caracteres."
- Aplica en: Landing (registro/login), Business, Suppliers, Mobile.
- Los nombres de persona se capturan en dos campos, **Nombre** y **Apellido**; al enviar se unen en `name` (`"Nombre Apellido"`) para la API.

## Fuera de alcance
- Lada, formato internacional, validación de existencia del número o del RFC ante el SAT.
- Migración masiva de teléfonos ya guardados.

## Preguntas abiertas
- Resuelta: nombres de empresa admiten dígitos y símbolos; RN-2 aplica solo a nombres de persona.
