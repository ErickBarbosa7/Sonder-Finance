# 037 · Plan
- `business/src/app/core/access.ts`: mapa sección → roles, `canAccess(roles, path)` y `roleGuard`.
- `app-layout.ts`: menú como `computed` filtrado con `canAccess`; grupos vacíos fuera.
- `app.routes.ts`: `canActivate: [roleGuard]` en las rutas hijas restringidas.
- Pruebas unitarias de `canAccess`, del menú y del guard.
