# 05 · Buenas prácticas

## Backend (Laravel)
- Controladores delgados: FormRequest valida → Action ejecuta → Resource responde.
- Una Action por caso de uso (`SubmitPurchaseRequest`, `AwardRfq`), en transacción (`DB::transaction`).
- Autorización con Policies; nunca `if role ==` en controladores.
- Enums PHP para estados con `canTransitionTo()`.
- Scope global por `company_id`; respuesta 404 para recursos ajenos.
- Eager loading (`with()`) para evitar N+1; activar `Model::preventLazyLoading()` en local.
- Folios generados con secuencia por empresa dentro de transacción.
- Archivos: validar mime y tamaño (máx. 10 MB), nombre aleatorio, URL firmada temporal.
- Rate limiting en login y registro. Contraseñas con `Password::defaults()`.
- Tareas lentas (PDF, correos) en Queue.
- Calidad: Laravel Pint (PSR-12), Larastan nivel 6+, Pest para pruebas.
- Pruebas: cada criterio de aceptación de una spec = un test Feature. Test obligatorio de aislamiento entre empresas por recurso.
- Nada hardcodeado: configuración en `.env`, reglas en constantes/enums, colores en tokens del tema (ver `06-codigo-limpio.md` §10).
- Seeders con datos demo realistas (constructora, hotel, 3 proveedores).

## Frontend web (Angular)
- Componentes standalone, `ChangeDetectionStrategy.OnPush`, signals para estado local, `input()`/`output()`.
- Nuevo control flow (`@if`, `@for` con `track`).
- Lazy loading por feature en rutas. Guards funcionales.
- Interceptores: token, `X-Company-Id`, manejo global de 401/403/500.
- Servicios de API tipados (interfaces generadas desde los Resources). Sin `any`.
- Formularios reactivos tipados; mensajes de error centralizados.
- Estado de servidor: servicio por feature con signals (`resource()`/`httpResource` cuando aplique). Sin NgRx en MVP.
- Tailwind con tokens en `@theme`; componentes base en librería `ui` (button, input, badge, table, modal, toast, empty-state, skeleton).
- Accesibilidad: HTML semántico, `label` en todo input, foco visible, navegación por teclado, `aria-live` en toasts. Revisar con axe.
- ESLint + Prettier. Pruebas de unidad en servicios y componentes críticos.

## Móvil (Flutter)
- Arquitectura por feature: `data` (DTOs, repositorios) / `domain` (modelos) / `presentation` (pantallas, widgets, providers).
- Riverpod para estado; `AsyncValue` para cargando/error/datos en cada pantalla.
- go_router con redirect por sesión.
- dio con interceptores (token, errores, reintento).
- Token en `flutter_secure_storage`.
- Modelos inmutables (`freezed` + `json_serializable`).
- Tema único en `core/theme` desde los tokens de `04-ux-ui.md`. Nada de colores sueltos en widgets.
- Widgets pequeños y `const` cuando sea posible.
- `flutter_lints` / `very_good_analysis`. Widget tests en flujo de nueva solicitud.

## Git y flujo de trabajo
- Ramas: `main` (estable/demo), `develop`, `feat/NNN-nombre-spec`, `fix/...`.
- Conventional Commits en inglés: `feat(api): add purchase request approval`.
- PR pequeños, enlazan la spec (`specs/NNN-...`). Checklist: tests pasan, criterios cumplidos, docs actualizados.
- `.env` nunca se sube. `.env.example` sí.
