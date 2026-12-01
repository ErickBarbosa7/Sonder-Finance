# 012 · Cotización capturada por compras

**Estado:** Hecha · **Apps:** Business, Suppliers · **Depende de:** 005, 010

## Objetivo
Permitir que el comprador registre cotizaciones que recibió por fuera de Sonder (teléfono, WhatsApp, correo, PDF) y dar de alta proveedores que no usarán el portal, para que toda cotización real entre al comparador.

## Historias de usuario
- Como comprador, quiero anotar la cotización que un proveedor me dio por teléfono o PDF, para compararla con las demás.
- Como comprador, quiero dar de alta un proveedor sin mandarle invitación, porque solo me pasa precios por fuera.
- Como admin, quiero saber qué cotizaciones capturó compras y de dónde salieron, para confiar en la comparación.

## Criterios de aceptación
**CA-1** Dado el modal "Agregar proveedor" (010), Cuando marco "Sin acceso a Sonder", Entonces el correo es opcional, no se crea cuenta ni se envía correo, y el proveedor queda vinculado `active` con la etiqueta "Sin acceso".
**CA-2** Dado una RFQ `open` con un proveedor invitado que no ha cotizado, Cuando el `buyer` o `admin` elige "Capturar cotización", Entonces registra precio unitario por artículo, IVA, días de entrega, condiciones de pago, vigencia, origen (Teléfono, Correo, WhatsApp, En persona, Otro) y, opcionalmente, un archivo (PDF o imagen, máx. 10 MB).
**CA-3** Dado una cotización capturada, Entonces se calcula igual que una enviada por el proveedor (subtotal, IVA, total), queda `submitted` y participa en el comparador con insignias normales.
**CA-4** Dado una cotización capturada, Entonces el comparador y su detalle muestran "Capturada por {nombre} · {origen}" y el enlace al archivo si existe.
**CA-5** Dado que el proveedor ya envió su cotización desde el portal, Entonces no se puede capturar otra por él (409). Dado una capturada, Cuando el proveedor entra al portal con la RFQ abierta, Entonces la ve como suya y puede corregirla; la corrección queda en el historial.
**CA-6** Dado la fecha límite vencida, Entonces el comprador aún puede capturar mientras la RFQ siga `open` (se registró por fuera a tiempo), con aviso "La fecha límite ya pasó".
**CA-7** Dado un `requester`, Entonces no puede capturar cotizaciones (403).
**CA-8** Toda captura queda en el historial de la RFQ con quién, cuándo y origen.
**CA-9** Dado un proveedor dado de alta que aún no activa su cuenta (010), Cuando se le invita a una solicitud de cotización, Entonces su correo dice "Crear mi contraseña y cotizar" y, al crear la contraseña, entra directo a esa solicitud. (Agregado por Erick el 2026-11-30.)

## Reglas de negocio
- RN-1 Una sola cotización vigente por proveedor y RFQ, sin importar quién la capture.
- RN-2 Los proveedores "Sin acceso" no aparecen en el directorio público hasta que alguien les dé acceso (se puede invitar después con el flujo de 010).
- RN-3 Archivos se guardan privados por empresa; solo usuarios de la empresa los descargan.

## UX
- En la RFQ, la lista de invitados muestra "Capturar cotización" junto a los que no han respondido.
- El formulario reutiliza el de cotizar de Suppliers (mismas columnas por artículo) más "Origen" y "Adjuntar cotización".
- Etiqueta en el comparador: chip gris "Capturada · Teléfono".

## Fuera de alcance
- Lectura automática (OCR) del PDF.
- Proveedores sin RFC.

## Preguntas abiertas
- Ninguna.
