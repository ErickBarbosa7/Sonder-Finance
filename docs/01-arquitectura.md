# 01 · Arquitectura

## Vista general
```
 Business (Angular) ─┐
 Suppliers (Angular) ─┼──HTTPS/JSON──> Sonder API (Laravel) ──> PostgreSQL
 Mobile (Flutter) ────┘                     │
                                            ├─> Storage (disco local en MVP; S3 después)
                                            ├─> Queue (database driver) → correos, PDF
                                            └─> Mail (Mailpit en local)
```
Una sola API. Toda regla de negocio vive en el backend.

## Stack

| Capa | Tecnología | Notas |
|------|-----------|-------|
| Backend | Laravel 13, PHP 8.5 | API REST `/api/v1` |
| Auth | Laravel Sanctum | Tokens Bearer (web y móvil) |
| Permisos | spatie/laravel-permission con teams | `team_id` = `company_id` |
| BD | PostgreSQL 16 | |
| Archivos | Disco `local` de Laravel (MVP); S3 después | URLs firmadas temporales |
| PDF | barryvdh/laravel-dompdf | Orden de compra |
| Docs API | Scribe | `/docs` |
| Web | Angular 22 (standalone, signals, zoneless) + Tailwind CSS 4 | Dos apps en un workspace |
| Móvil | Flutter 3 + Riverpod + go_router + dio | Android prioritario |
| Contenedores | Docker Compose (api, postgres, mailpit) | La API corre en contenedor PHP 8.5 con pdo_pgsql |

## Estructura de carpetas

### `apps/api` (Laravel)
```
app/
├── Domain/                  Lógica por dominio
│   ├── Auth/
│   ├── Companies/           Company, Department, membresías
│   ├── Requests/            PurchaseRequest + items + aprobación
│   ├── Suppliers/           Supplier, vínculo con empresa
│   ├── Sourcing/            Rfq, Quotation
│   └── Orders/              PurchaseOrder, GoodsReceipt
│       ├── Actions/         Casos de uso (ApprovePurchaseRequest...)
│       ├── Models/
│       ├── Enums/           Estados
│       ├── Policies/
│       └── Events/
├── Http/
│   ├── Controllers/Api/V1/  Delgados: validan, llaman Action, devuelven Resource
│   ├── Requests/            FormRequest (validación)
│   └── Resources/           API Resources (forma de respuesta)
└── Support/Tenancy/         Scope global por company_id
tests/Feature/               Un test por criterio de aceptación de la spec
```

### `apps/web` (Angular)
Workspace Angular con dos proyectos y una librería compartida:
```
apps/web/
├── projects/
│   ├── business/src/app/
│   │   ├── core/            auth, interceptors, guards, layout
│   │   ├── features/        requests/, suppliers/, rfqs/, orders/, settings/
│   │   └── app.routes.ts    Lazy loading por feature
│   ├── suppliers/src/app/   misma estructura
│   └── ui/                  Librería compartida: componentes, tokens, api-client
```
> Decisión: un solo workspace con dos aplicaciones, para compartir la librería `ui` sin duplicar código. Son dos apps desplegables independientes.

### `apps/mobile` (Flutter)
```
lib/
├── core/        api client (dio), auth storage, router, theme
├── features/
│   ├── auth/    data/ domain/ presentation/
│   ├── requests/
│   ├── notifications/
│   └── profile/
└── main.dart
```

## Multiempresa (tenancy)
- Tablas operativas tienen `company_id`.
- Trait `BelongsToCompany` aplica global scope con la empresa activa del usuario (header `X-Company-Id` validado contra membresía).
- Policies verifican rol dentro de la empresa.
- Proveedores no tienen empresa activa: acceden solo a RFQ/órdenes donde son participantes.

## Entornos
`local` (Docker) y `demo` (servidor para presentación). Variables en `.env`, nunca en Git.
