# 050 · Plan técnico

## API · Comando

Archivo nuevo: `apps/api/app/Console/Commands/SeedShowcase.php`

- Firma: `php artisan sonder:demo-seed {--fresh} {--force}`.
- Flujo:
  1. Resolver `isProduction = app()->environment('production')`.
  2. Si `isProduction` y no hay `config('sonder.demo_seed_enabled')` ni `--force`, abortar con error y código distinto de 0, sin tocar la BD.
  3. Si `--force` en producción, mostrar advertencia visible.
  4. Falsificar correo: `Mail::fake()` y forzar `config(['mail.default' => 'array'])` para que ninguna notificación salga por SMTP.
  5. Ejecutar `RoleSeeder` y `ShowcaseSeeder` (con `--fresh` propagado), dentro de una transacción.
  6. Imprimir tabla de accesos (correo, perfil, rol) y la contraseña única; recordar `--fresh`.
- Nunca se registra en `DatabaseSeeder`; el deploy no lo ejecuta.

Config: `apps/api/config/sonder.php` → `'demo_seed_enabled' => (bool) env('DEMO_SEED_ENABLED', false)`.
Env: `apps/api/.env.example` → `# DEMO_SEED_ENABLED=false` en el bloque de producción.

## API · Datos

Archivo nuevo: `apps/api/database/seeders/ShowcaseData.php`

- Constantes con los arreglos deterministas: empresas, departamentos, usuarios/roles, proveedores, solicitudes, ítems, RFQs, cotizaciones, órdenes.
- Fechas siempre relativas (`now()->addDays(...)`), sin `random` ni `fake()`.

Archivo nuevo: `apps/api/database/seeders/ShowcaseSeeder.php`

- Sin factories ni faker: usa `User::create`/`updateOrCreate`, `Company`, `Department` (`withoutGlobalScopes()->forceCreate`), `Supplier`.
- Empresas: `Constructora del Bajío`, `Hotel Sierra Azul` con RFC fijos.
- Departamentos por empresa (Construcción, Administración, Mantenimiento; Gerencia, Ama de llaves, Alimentos y bebidas).
- Usuarios: `User::factory()` no se usa. Crear con `password` fijo (hash por el cast), `email_verified_at = now()`, `type` correcto y roles por empresa con `setPermissionsTeamId`.
  - Empresa: `memberOf` replicado a mano (attach a `company_user` con `department_id` + `assignRole`).
  - Proveedor: `type = supplier`, attach a `supplier_user`.
- Proveedores (8): 5 de construcción (3 `active`, 1 `invited`, 1 sin portal `has_portal=false` con `onboarded_by_company_id`) y 3 de hotel, reutilizando uno compartido.
- Vínculos: `companies()->attach` con `status`, `invited_by`, `invited_at`, `responded_at`.
- Solicitudes (12) con `CreatePurchaseRequest` usando `CurrentCompany`; transiciones con `transitionTo` para cubrir los 7 estados.
- RFQs (3) con `CreateRfq`: 2 abiertas con 2–3 `SubmitQuotation` (precios donde la más barata no sea la más rápida, una que rebase lo estimado) y 1 cerrada.
- Órdenes (6) con `IssueOrder::direct` y estados vía `transitionTo`; 1 con `RegisterReceipt` parcial.
- `--fresh`: antes de sembrar, borrar solo los registros demo identificados por RFC de empresas, RFC de proveedores y correos `@demo.sonder.mx`, en orden compatible con las claves foráneas.
- Idempotencia sin `--fresh`: si ya existe la empresa demo, abortar (o el comando valida antes de llamar al seeder).

## Business / Suppliers / Mobile

Sin cambios de código. Solo consumen los datos sembrados a través del API.

## Documentación

- `docs/07-despliegue.md`: nueva sección "Datos de demostración" con el flag, el comando, la advertencia y la limpieza. Ajustar la regla "la base no tiene datos de demostración" a "por defecto no; solo con comando explícito".
- `specs/README.md`: agregar la fila 050 en el índice.

## Pruebas

Archivo: `apps/api/tests/Feature/Console/SeedShowcaseTest.php` (RefreshDatabase).

- CA-1: `artisan('sonder:demo-seed')->assertSuccessful()` e imprime credenciales.
- CA-2: con `app()->detectEnvironment(fn () => 'production')` y sin flag, `assertFailed()` y sin registros.
- CA-3: correr dos veces sin `--fresh` falla; con `--fresh` no duplica (conteos estables).
- CA-4: `Mail::fake()`/`Notification` verifican que no se envía correo y que sí hay notificaciones en `notifications`.
- CA-5: existen 8 usuarios demo con rol y empresa correctos.
- CA-6: 2 empresas, 8 proveedores y vínculos `active`/`invited`/sin portal.
- CA-7: existen los 7 estados de `purchase_requests`.
- CA-8: 3 RFQs, cotizaciones y orden de precios/tiempos esperado.
- CA-9: 6 órdenes con los 5 estados y una recepción parcial.
- CA-10: cada perfil tiene notificaciones.
- CA-11: dos corridas `--fresh` producen los mismos títulos y conteos.
- CA-12: prueba estática o lint que el seeder no usa `fake(`/`Factory` (grep en test).
- CA-13: doc contiene el comando y `--fresh` (prueba de que la sección existe).
- CA-14: validación manual en Render/Netlify (checklist, no automatizable en CI).
