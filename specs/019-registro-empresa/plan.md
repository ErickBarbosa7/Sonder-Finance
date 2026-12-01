# 019 · Plan

- Migración `create_company_roles`: crea los roles con solo migrar.
- `RegisterCompany` + `POST /company/register` (throttle): empresa, departamento "General", usuario admin+buyer, token.
- Dashboard devuelve `setup` para admin; Inicio muestra "Primeros pasos" con avance y opción de ocultar.
- Landing: `/crear-cuenta`; "Soy empresa" y la tarjeta de empresas llevan ahí; el login enlaza al registro.
- Producción: `php artisan migrate --force`, sin seeders. `DemoSeeder` queda solo para desarrollo.
