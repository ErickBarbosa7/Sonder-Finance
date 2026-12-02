# Plan · 025 Rediseño editorial de landing y acceso

## Orden

1. Verificar estado actual con servidor de `landing` y build limpio.
2. Ajustar `angular.json` para habilitar pruebas unitarias de `landing`.
3. Rehacer `auth-aside.ts` como panel editorial compartido.
4. Rehacer `home.ts` con hero, maqueta única, pasos en línea y columnas por público.
5. Rehacer `login.ts` y `signup.ts` sobre el panel compartido, sin tocar el handoff `#token`.
6. Documentar la dirección visual en `design/design.md` y `docs/04-ux-ui.md`.
7. Añadir pruebas por CA y verificar build, tests y servidor.

## Decisiones técnicas

- Un solo array `comparisonMock` en `home.ts`. Las etiquetas se calculan desde montos.
- El menú de acceso usa `app=business|suppliers`. `LoginPage` solo lo usa como etiqueta.
- `AuthAside` recibe `appLabel` opcional; si no llega, muestra “Acceso único”.
- Sin nuevos componentes de UI. Las reglas y la retícula se hacen con utilidades de Tailwind.
- `sd-auth-layout` queda intacto; spec 011 se cumple en la landing.

## Verificación

- `npm test -- --project=landing`
- `npm run build -- --project=landing`
- `npm start -- --project=landing`
- Revisión manual a 390 px y 1440 px, claro y oscuro.
