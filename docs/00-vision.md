# 00 · Visión del producto

## Qué es Sonder
Sistema de gestión de compras (procurement) multiempresa. Reemplaza Excel, correos y WhatsApp por un flujo digital con trazabilidad: solicitud → aprobación → cotización → orden → recepción.

## Problema
Las PyMEs pierden información de compras, duplican pedidos, no saben quién autorizó qué ni cuánto gastan por área.

## Enfoque
El núcleo diferenciador es **cotizaciones y comparación de proveedores**. Solicitudes, aprobaciones y órdenes existen para alimentar y cerrar ese flujo.

## Usuarios (personas)

| Persona | App | Objetivo principal | Frustración actual |
|---------|-----|--------------------|--------------------|
| Empleado solicitante (ej. residente de obra) | Mobile | Pedir material rápido desde campo y saber cuándo llega | No sabe si su pedido avanzó |
| Aprobador (jefe de área) | Business | Autorizar sin perder tiempo | Solicitudes dispersas en chats |
| Comprador | Business | Conseguir mejor precio y cerrar órdenes | Comparar cotizaciones en Excel |
| Administrador / propietario | Business | Control de usuarios, proveedores y gasto | Sin visibilidad del gasto |
| Proveedor | Suppliers | Recibir solicitudes y vender | Cotizaciones por correo sin seguimiento |

## Alcance MVP (entrega)

| Módulo | Business | Suppliers | Mobile |
|--------|:-------:|:--------:|:-----:|
| Autenticación | ✔ | ✔ (registro público) | ✔ |
| Dashboard / inicio | ✔ básico | ✔ básico | ✔ |
| Solicitudes de compra | ver, aprobar, rechazar | — | crear, seguir, historial |
| Adjuntos (foto/documento) | ver | ver | subir |
| Departamentos y usuarios | CRUD | — | perfil |
| Proveedores | directorio, invitar, vincular | perfil empresarial | — |
| RFQ y cotizaciones | crear RFQ, comparar, seleccionar | ver RFQ, enviar cotización | — |
| Órdenes de compra | generar, PDF | ver, aceptar, actualizar entrega | — |
| Recepción | registrar recibido/faltante | — | — |
| Notificaciones | in-app | in-app | in-app (+ push opcional) |

### Roles MVP
`owner`, `admin`, `buyer`, `approver`, `requester`. Un usuario puede tener varios roles. Proveedores tienen su propio tipo de cuenta.

## Fuera de alcance (no implementar)
Suscripciones y cobro, presupuestos por departamento, evaluación de proveedores, catálogo de productos del proveedor, verificación documental de proveedores, reportes avanzados, aprobaciones multinivel configurables, multi-sucursal, usuario en varias empresas desde móvil, facturación electrónica (CFDI), integración bancaria, firma electrónica, RLS en PostgreSQL.

## Criterio de éxito de la entrega
Demo en vivo del flujo núcleo completo con 2 empresas de prueba y 3 proveedores, sin que una empresa vea datos de la otra.
