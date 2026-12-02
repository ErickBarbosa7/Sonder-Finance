# Plan · 031 Validación de campos

## Enfoque
Una sola fuente de reglas por capa y luego aplicarla pantalla por pantalla. Primero API (fuente de verdad), después `ui` web, luego cada app, al final mobile.

## API (Laravel)
- Nuevas reglas en `app/Rules/`: `MexicanPhone` (`^[0-9]{10}$`), `PersonName` (RN-2), `Rfc` (RN-3).
- Reemplazar `'phone' => ['nullable','string','max:30']` por la regla en: `SupplierTeamController`, `UpdateCompanyRequest`, `CompanyUserRequest`, `OnboardSupplierRequest`, `RegisterCompanyRequest`, `RegisterSupplierRequest`, `UpdateSupplierProfileRequest`.
- `name` de persona (`user.name`, `contact_name`, `requester_name`, equipo) usa `PersonName`. Nombre de empresa no.
- `rfc` usa `Rfc` donde exista.
- Montos: `items.*.unit_price` y `quantity` ya tienen tope; agregar `decimal:0,2` en dinero.
- Mensajes en español en `lang/es`.
- Los datos viejos no se migran (CA-7): la regla solo corre al guardar.

## Web (`apps/web/projects/ui`)
- `validators.ts` con `phoneValidator`, `personNameValidator`, `rfcValidator`, `moneyValidator` y constantes `LIMITS` (RN-4).
- Directivas standalone: `sdPhone` (filtra a dígitos, máx. 10, `inputmode=numeric`), `sdMaxlength` + contador opcional, `sdMoney` (solo números, 2 decimales), `sdUppercase` para RFC.
- Mensajes de error comunes en `field.ts` (ya muestra error bajo el campo).

## Aplicación por app
- Landing: `text-field.ts`, `signup-rules.ts`, formularios de registro.
- Business: `users-page`, `company-page`, `onboard-supplier-modal`, `new-request-page`, `reject-modal`, `capture-quote-modal`, `direct-order-modal`, `new-rfq-modal`, `departments-page`, `suppliers-page`.
- Suppliers: `team-page`, `company-fields`, `rfq-page`, `order-page`, `discover-companies`.

## Mobile (Flutter)
- `lib/core/validation/validators.dart` con las mismas reglas y `inputFormatters` (dígitos, largo).
- Aplicar en `new_request_screen.dart`, `profile_screen.dart` y `login_screen.dart`.

## Pruebas
- API: feature tests por regla (válido, inválido, tope) en `tests/Feature/Validation`.
- Web: specs de validadores y directivas en `ui`; spec de al menos un formulario por app.
- Mobile: tests unitarios de `validators.dart`.

## Riesgos
- Cuentas demo/seed con teléfonos aleatorios de 10 dígitos (`'473'.random_int(1000000, 9999999)`) cumplen; revisar que `DemoSeeder` y factories generen 10 dígitos.
- Cambios de largo no deben truncar datos existentes en pantallas de edición.
