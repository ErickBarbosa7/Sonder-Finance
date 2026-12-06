# 050 · Tareas

- [ ] T1 Crear `ShowcaseData.php` con los arreglos deterministas (empresas, departamentos, usuarios, proveedores, solicitudes, RFQs, cotizaciones, órdenes).
- [ ] T2 Crear `ShowcaseSeeder.php`: empresas y departamentos.
- [ ] T3 Usuarios y roles de los tres perfiles (empresa, solicitante, proveedor) sin factories.
- [ ] T4 Proveedores (8) y vínculos `active` / `invited` / sin portal.
- [ ] T5 Solicitudes (12) cubriendo `pending`, `approved`, `in_sourcing`, `ordered`, `completed`, `rejected`, `cancelled`.
- [ ] T6 RFQs (3) con cotizaciones comparables (la más barata no es la más rápida).
- [ ] T7 Órdenes (6) en todos los estados y una recepción parcial.
- [ ] T8 Notificaciones in-app coherentes por perfil.
- [ ] T9 Comando `sonder:demo-seed` con `--fresh`, `--force` y tabla de credenciales al final.
- [ ] T10 Bloqueo en producción (`DEMO_SEED_ENABLED`) y mailer falsificado.
- [ ] T11 Tests CA-1 a CA-14 en `tests/Feature/Console/SeedShowcaseTest.php`.
- [ ] T12 Actualizar `docs/07-despliegue.md`, `specs/README.md` y `apps/api/.env.example`.
- [ ] T13 Verificación manual contra Render/Netlify (checklist CA-14).
