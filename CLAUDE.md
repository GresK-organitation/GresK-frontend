@AGENTS.md
@docs/DESIGN_SYSTEM.md
@docs/SCREENS.md
@docs/ARCHITECTURE.md
@docs/TYPES.md
@docs/AUTH.md

## Normas del proyecto

El plan de refactor y las normas viven en el repositorio del backend (`gresk-backend`):

- `docs/engineering/conventions.md`: convenciones de código y de la API REST.
- `docs/engineering/module-checklist.md`: cuándo un módulo está terminado.
- `docs/engineering/refactor-plan.md`: estado del refactor por fases, también para el frontend.

Verificación antes de cada push: `npm ci && npm run lint && npm run typecheck && npm test && npm run build`.
Gestor de paquetes: npm (no usar pnpm ni yarn). Versión de Node: `.nvmrc`.
