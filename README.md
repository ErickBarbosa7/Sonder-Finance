# Sonder

Plataforma de gestión de compras empresariales (Procurement) que conecta empleados, compradores y proveedores.

> Compras claras. Empresas conectadas.

## Entregables

| # | Aplicación | Tecnología | Usuarios | Carpeta |
|---|-----------|-----------|----------|---------|
| 01 | Sonder Business — panel empresarial | Angular | Administrador, comprador, aprobador | `apps/web/projects/business` |
| 02 | Sonder Suppliers — portal de proveedores | Angular | Proveedores | `apps/web/projects/suppliers` |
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
│   ├── 06-glosario.md       Términos del dominio
│   ├── 07-despliegue.md     Despliegue a producción
│   ├── 08-publicacion-play-store.md  Publicar la app en Google Play
│   └── como-levantar-el-proyecto.md  Guía paso a paso para no técnicos
├── specs/               Specs SDD (una carpeta por funcionalidad)
├── design/              design.md + referencias visuales y prototipos
└── apps/
    ├── api/             Laravel 13
    ├── web/             Angular 22 workspace
    │   └── projects/    business · suppliers · ui (librería compartida)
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

## Arranque en local

> Guía detallada y sin tecnicismos: [`docs/como-levantar-el-proyecto.md`](docs/como-levantar-el-proyecto.md).

Requisitos: Docker, Node 26, Flutter 3.50. PHP local no es necesario: la API corre en Docker.

```bash
# 1. API (Laravel en :8000), PostgreSQL (:5432) y Mailpit (:8025)
cp apps/api/.env.example apps/api/.env
docker compose up -d --build
docker compose exec api composer install
docker compose exec api php artisan key:generate
docker compose exec api php artisan migrate
# → http://localhost:8000/api/v1/health

# 2. Web
cd apps/web && npm install
npx ng serve business     # http://localhost:4200
npx ng serve suppliers    # http://localhost:4300

# 3. Móvil (emulador Android)
cd apps/mobile && flutter pub get && flutter run
```

Comandos artisan, composer y pest: `docker compose exec api <comando>`.

## Calidad

| App | Lint | Pruebas |
|-----|------|---------|
| api | `docker compose exec api ./vendor/bin/pint --test` · `... ./vendor/bin/phpstan analyse` | `docker compose exec api ./vendor/bin/pest` |
| web | — | `npx ng test business --watch=false` |
| mobile | `flutter analyze` | `flutter test` |

## Cuentas demo

Ejecuta `docker compose exec api php artisan migrate:fresh --seed`. La contraseña de todas las cuentas es `password`.

| Correo | Empresa | Roles |
|--------|---------|-------|
| owner@sonder.test | Constructora del Bajío | Propietario, Administrador |
| compras@sonder.test | Constructora del Bajío | Comprador |
| aprobador@sonder.test | Constructora del Bajío | Aprobador |
| empleado@sonder.test | Constructora del Bajío | Solicitante (app móvil) |
| hotel@sonder.test | Hotel Sierra Azul | Propietario, Administrador |
| proveedor@sonder.test | Aceros del Centro (proveedor) | Portal Suppliers |
| tuerca@sonder.test | Ferretería La Tuerca (proveedor con invitación pendiente) | Portal Suppliers |

Los correos de invitación y recuperación de contraseña llegan a Mailpit: http://localhost:8025
