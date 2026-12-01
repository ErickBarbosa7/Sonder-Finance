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
│   └── 06-glosario.md       Términos del dominio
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

Requisitos: Docker, PHP 8.5 con `pdo_pgsql`, Composer, Node 26, Flutter 3.50.

```bash
# 1. Servicios (PostgreSQL :5432, MinIO :9000/:9001, Mailpit :8025)
docker compose up -d

# 2. API → http://localhost:8000/api/v1/health
cd apps/api
cp .env.example .env && composer install && php artisan key:generate
php artisan migrate
php artisan serve

# 3. Web
cd apps/web && npm install
npx ng serve business     # http://localhost:4200
npx ng serve suppliers    # http://localhost:4300

# 4. Móvil (emulador Android)
cd apps/mobile && flutter pub get && flutter run
```

## Calidad

| App | Lint | Pruebas |
|-----|------|---------|
| api | `./vendor/bin/pint --test` · `./vendor/bin/phpstan analyse` | `./vendor/bin/pest` |
| web | — | `npx ng test business --watch=false` |
| mobile | `flutter analyze` | `flutter test` |
