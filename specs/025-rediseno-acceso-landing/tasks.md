# Tasks · 025 Rediseño editorial de landing y acceso

- [x] T1 Verificar servidor y build actuales de `landing`.
- [x] T2 Añadir target `test` de `landing` en `apps/web/angular.json`.
- [x] T3 Rehacer `auth-aside.ts`: retícula, etiqueta de app, sin orbes ni tarjeta rotada (CA-6, CA-7).
- [x] T4 Rehacer `home.ts`: hero editorial, menú de acceso, maqueta única derivada de datos (CA-1, CA-2, CA-5).
- [x] T5 Convertir “Cómo funciona” en línea numerada con responsables (CA-3).
- [x] T6 Convertir empresas y proveedores en columnas con reglas (CA-4).
- [x] T7 Rehacer `login.ts`: frase de spec 011, tarjeta sobre `slate-50`, handoff intacto (CA-6, CA-8).
- [x] T8 Rehacer `signup.ts` sobre el panel compartido, sin perder pasos ni validación (CA-7).
- [x] T9 Documentar dirección visual en `design/design.md` y `docs/04-ux-ui.md`.
- [x] T10 Añadir `home.spec.ts`, `login.spec.ts` y `signup.spec.ts` con una prueba por CA.
- [x] T11 Ejecutar tests, build y servidor; revisar responsive, dark y contraste (CA-8).
- [x] T12 Corregir contraste en `auth-aside.ts`: label de app, números de paso (`#48634b` ratio ~2.4 — falla WCAG AA) y pie con `rgba(...,0.6)` ilelegible sobre `#0c100e` (CA-8).
- [x] T13 Aislar tokens Alpine Sage del override `html.dark` de `sonder.css`: `html.dark` sobreescribe `--surface: #121b2e` (sonder), que tenía mayor especificidad que `:root`; fix en `styles.css` con bloque `html.dark` propio que restaura tokens Alpine Sage.
- [x] T15 Mover tokens Alpine Sage a `sonder.css` (fuente de verdad global) y manejar dark-mode override ahí; eliminar duplicados de `styles.css` de landing.
- [ ] T14 Actualizar sección UX de esta spec y `design/design.md` con tokens Alpine Sage adoptados (DM Sans/Mono, `--bg`, `--accent`, paleta Mineral Alpino y Pine Sage).
