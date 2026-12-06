# 050 · Tareas

- [x] T1 Crear `ShowcaseData.php` con los arreglos deterministas (empresas, departamentos, usuarios, proveedores, solicitudes, RFQs, cotizaciones, órdenes).
- [x] T2 Crear `ShowcaseSeeder.php`: empresas y departamentos.
- [x] T3 Usuarios y roles de los tres perfiles (empresa, solicitante, proveedor) sin factories.
- [x] T4 Proveedores (8) y vínculos `active` / `invited` / sin portal.
- [x] T5 Solicitudes (12) cubriendo `pending`, `approved`, `in_sourcing`, `ordered`, `completed`, `rejected`, `cancelled`.
- [x] T6 RFQs (3) con cotizaciones comparables (la más barata no es la más rápida).
- [x] T7 Órdenes (6) en todos los estados y una recepción parcial.
- [x] T8 Notificaciones in-app coherentes por perfil.
- [x] T9 Comando `sonder:demo-seed` con `--fresh`, `--force` y tabla de credenciales al final.
- [x] T10 Bloqueo en producción (`DEMO_SEED_ENABLED`) y mailer falsificado.
- [x] T11 Tests CA-1 a CA-14 en `tests/Feature/Console/SeedShowcaseTest.php`.
- [x] T12 Actualizar `docs/07-despliegue.md`, `specs/README.md` y `apps/api/.env.example`.
- [ ] T13 Verificación manual contra Render/Netlify (checklist CA-14).
