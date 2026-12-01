# Sonder

Plataforma de gestión de compras empresariales (Procurement) que conecta empleados, compradores y proveedores.

> Compras claras. Empresas conectadas.

## Entregables

| # | Aplicación | Tecnología | Usuarios | Carpeta |
|---|-----------|-----------|----------|---------|
| 01 | Sonder Business — panel empresarial | Angular | Administrador, comprador, aprobador | `apps/business` |
| 02 | Sonder Suppliers — portal de proveedores | Angular | Proveedores | `apps/suppliers` |
| 03 | Sonder Mobile — app de empleados | Flutter | Empleados solicitantes | `apps/mobile` |
| — | Sonder API — backend común | Laravel + PostgreSQL | Todas las apps | `apps/api` |

## Metodología: Spec-Driven Development (SDD)

Ninguna funcionalidad se programa sin spec aprobada. Ver [`specs/README.md`](specs/README.md).

## Estructura

```
Sonder/
├── README.md            Este archivo
├── CLAUDE.md            Reglas para agentes de IA en el repo
├── docs/                Documentación base (fuente de verdad)
│   ├── 00-vision.md         Producto, alcance MVP, fuera de alcance
│   ├── 01-arquitectura.md   Arquitectura, stack, estructura de carpetas
│   ├── 02-modelo-datos.md   Entidades, tablas, estados
│   ├── 03-api.md            Convenciones REST y endpoints
│   ├── 04-ux-ui.md          Sistema de diseño, UX web y móvil
│   ├── 05-buenas-practicas.md  Backend, Angular, Flutter, Git, pruebas
│   └── 06-glosario.md       Términos del dominio
├── specs/               Specs SDD (una carpeta por funcionalidad)
├── design/              Referencias visuales y prototipos (Figma exports)
└── apps/
    ├── api/             Laravel 12
    ├── business/        Angular 20
    ├── suppliers/       Angular 20
    └── mobile/          Flutter 3
```

## Flujo núcleo (lo que debe funcionar de punta a punta)

1. Empleado crea solicitud en **Mobile**.
2. Aprobador aprueba o rechaza en **Business**.
3. Comprador crea solicitud de cotización (RFQ) e invita proveedores.
4. Proveedor responde cotización en **Suppliers**.
5. Comprador compara y selecciona.
6. Se genera orden de compra (PDF).
7. Proveedor actualiza estado de entrega; empresa registra recepción.
8. Orden cerrada. Empleado ve el resultado en **Mobile**.
