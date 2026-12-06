# Reglas del repositorio Sonder

Repo: https://github.com/ErickBarbosa7/Sonder-Finance (monorepo).
Equipo: Erick + Claude (agente de IA). Sin más integrantes.

## Enfoque del proyecto
- El corazón de Sonder es **cotizaciones y comparación** (specs 004, 005). Todo lo demás existe para alimentar o consumir ese flujo.
- Prioridad de implementación: 000 → 001 → 002 → 003 → 004 → **005** → 006 → 007.
- La experiencia del comparador de cotizaciones es la pieza de mayor calidad visual y de UX del proyecto.
- Ante duda de alcance, elegir la opción que fortalezca cotizaciones/comparación y recortar lo demás.

## Metodología SDD
- Antes de escribir código debe existir `specs/NNN-nombre/spec.md` con estado `Aprobada`. Si no existe, se escribe primero la spec y se pide aprobación a Erick.
- Orden: spec → plan.md → tasks.md → implementación → verificación.
- Cada criterio de aceptación (CA) tiene al menos una prueba.
- Fuente de verdad: `docs/`. Si el código contradice `docs/`, se actualiza la spec y el doc; no se improvisa.
- Alcance: solo el MVP definido en `docs/00-vision.md`. Lo marcado "Fuera de alcance" no se implementa.

## Git
### Ramas
- `main`: estable, solo recibe merges desde `develop`. Nunca se hace commit directo.
- `develop`: integración. Nunca se hace commit directo salvo cambios triviales de documentación.
- Ramas de trabajo creadas desde `develop`:
  - `feat/NNN-descripcion-corta` (ej. `feat/005-quotation-comparison`)
  - `fix/descripcion-corta`
  - `docs/descripcion-corta`
  - `chore/descripcion-corta`
  - `refactor/descripcion-corta`
- Una rama = una spec o una tarea acotada. Ramas cortas; se borran al fusionar.

### Flujo
1. `git switch develop && git pull`
2. `git switch -c feat/NNN-...`
3. Commits pequeños y atómicos.
4. Antes de fusionar: lint y pruebas pasan, CA de la spec cumplidos, docs actualizados.
5. Pull Request `feat/...` → `develop` (merge con `--no-ff` o squash si los commits son ruidosos).
6. Al cerrar un hito estable: PR `develop` → `main` y tag semántico (`v0.1.0`, `v0.2.0`...).

### Commits
- Conventional Commits en inglés: `tipo(alcance): descripción en imperativo`.
  - Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `build`, `ci`.
  - Alcances: `api`, `business`, `suppliers`, `mobile`, `ui`, `specs`, `docs`, `repo`.
  - Ej.: `feat(api): add quotation comparison endpoint`
- Asunto ≤ 72 caracteres, sin punto final. Cuerpo opcional explica el porqué.
- Referenciar la spec en el cuerpo cuando aplique: `Refs: specs/005-cotizaciones`.
- **No agregar líneas `Co-Authored-By` ni ninguna atribución de IA** en commits ni en PRs.
- Claude solo hace commit, push o PR cuando Erick lo pide.
- Nunca `push --force` a `main` o `develop`. Nunca reescribir historia publicada.

### Seguridad
- Nunca subir `.env`, llaves, tokens ni credenciales. Solo `.env.example`.
- No subir dependencias ni builds (`vendor/`, `node_modules/`, `build/`, `dist/`).

## Código
- Multiempresa: toda consulta operativa se filtra por `company_id` en el backend. Nunca confiar en el frontend.
- Idioma: interfaz en español (México). Código, tablas, variables y commits en inglés.
- **Nada hardcodeado**: ni colores, textos de configuración, URLs, correos, tasas, límites ni listas de opciones en el código. Van en tokens del tema (`sonder.css`), `.env`/config, constantes o enumeraciones con nombre, o en la base de datos. Solo usar tokens que existan en el tema.
- Seguir `docs/05-buenas-practicas.md`, `docs/04-ux-ui.md` y `docs/06-codigo-limpio.md`.
