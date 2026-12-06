# Backward compatibility

What this repository treats as a **protected contract surface**, and the path a change to one must take. Review skills (`om-code-review`, `om-auto-review-pr`) check every PR against this file; implementation skills warn when a change breaks a surface listed here.

## Current stage

The project is pre-release (`0.1.0`, no production deployment, no external API consumers). The domain model, `ApprovalStatus` values and route-group audiences are **provisional** until product discovery (`AGENTS.md` → "Provisional until product discovery"), so they may change — but changes still follow the paths below, because databases already migrated by contributors and CI must keep working. When the first environment with real data or an external consumer exists, revisit this file (deprecation windows, versioning) in the same PR that introduces it.

## Protected surfaces

### 1. Database schema and migrations — `packages/db/src/migrations/`, `packages/db/src/entities/`

- **Breaking:** editing, renaming or deleting an applied migration; changing an entity without a migration; dropping/renaming a table, column or native enum (`ApprovalStatus`, `SolutionStage`, `SolutionElementKind` …) or removing an enum value; adding NOT NULL without a default/backfill; changing a foreign-key delete rule.
- **Required path:** change the entity → `npm run db:migration:create` → read the generated SQL → `npm run db:migrate` on a local database. Never `schema:update` against shared databases. Destructive changes (drop/rename, enum value removal, NOT NULL) get a data-migration step in the migration and a rollback note in the PR body; such PRs are `risk-high` (`SDLC.md`). Seeders stay idempotent and must run on both a fresh and an already-seeded database.

### 2. Domain vocabulary and schemas — `@csa/core` (`packages/core/src/index.ts`)

- **Surface:** the exported `const` objects and union types (stages, statuses, element kinds), Zod input schemas, `DomainError` subclasses and their stable `code` values, `ActionResult`, `createDiContainer()`.
- **Breaking:** removing or renaming an export or a vocabulary value; changing a `DomainError` `code`; narrowing a schema so previously valid input is rejected; changing the `ActionResult` shape.
- **Required path:** update every consumer (`@csa/db` enum mappings + migration, `@csa/app` services/actions/pages, tests) in the same PR. A vocabulary value change that touches a native enum also follows surface 1. Error `code`s are treated as stable identifiers — add new codes rather than repurposing old ones.

### 3. Data-layer API — `@csa/db` (`packages/db/src/index.ts`)

- **Surface:** the explicit `entities` array and entity classes, `createOrmConfig()`, `initOrm()`, the CLI config `mikro-orm.config.ts` (including its `glob` exclusion of `*.d.ts`/`*.test.ts`).
- **Breaking:** changing these signatures or removing an entity from the array; changing the CLI glob so colocated tests are loaded again.
- **Required path:** update `@csa/app` (container, services) and the integration-test harness in the same PR; keep `serverExternalPackages` in `next.config.ts` in sync when MikroORM packages change.

### 4. UI component API — `@csa/ui` (`./components/*`, `./lib/*`, `./globals.css`)

- **Surface:** exported components (`badge`, `button`, `card`, `table` …) and their props/variants, `cn()` in `lib/utils`, theme tokens in `globals.css`.
- **Breaking:** removing a component, prop or `cva` variant; renaming or removing a theme token; changing the `exports` subpath patterns.
- **Required path:** update every usage in `@csa/app` in the same PR; when regenerating a component with the shadcn CLI, diff against the current file and keep local changes and the `@csa/ui/lib/utils` import.

### 5. Routes and server actions — `packages/app/src/app/**`

- **Surface:** page URLs (`/` in `(site)`, `/admin` in `(admin)/admin`), server actions created with `defineAction` (each is a public HTTP endpoint), route handlers (`route.ts`) when added, and the `ActionResult` they return.
- **Breaking:** removing or renaming a URL that is linked from elsewhere or covered by an integration test; changing an action's input schema or result in a way existing clients/forms do not handle; moving a page between route groups (changes its layout and styling).
- **Required path:** update links (`typedRoutes` type-checks them), forms and integration tests in the same PR; add a redirect when an old URL may be bookmarked once the app is deployed. Authorization stays in the service whatever the route change.

### 6. Environment and configuration

- **Surface:** variables in `.env.example` (`DATABASE_URL`, `DB_POOL_MIN`, `DB_POOL_MAX`, `DB_DEBUG`, `LOG_LEVEL`), validated by `packages/db/src/env.ts` and `packages/app/src/server/env.ts`; the single root `.env` loaded by `next.config.ts` and the MikroORM CLI; `docker-compose.yml` service names and ports.
- **Breaking:** renaming or removing a variable, making an optional one required, changing its accepted format, changing the compose service name/port used by `db:up`.
- **Required path:** update `.env.example`, both env schemas and their tests, `README.md` setup notes and the integration-test harness (`packages/app/tests/integration/global-setup.ts`) in the same PR; call it out in the PR body so contributors update their local `.env`.

### 7. Developer commands and CI

- **Surface:** root `package.json` scripts listed in `AGENTS.md` → "Commands" (also used by `.ai/agentic.config.json` `validation.commands` and `SDLC.md`), and the job `name:` values in `.github/workflows/ci.yml` (`Lint and typecheck`, `Unit tests (100% coverage)`, `Build`, `Integration tests (Testcontainers + agent-browser)`), which branch protection on `main` requires, plus the CI artifact names `coverage` and `integration-screenshots`.
- **Breaking:** renaming or removing a script or a job name; changing what a gate script covers (e.g. dropping the coverage threshold).
- **Required path:** update `AGENTS.md`, `.ai/agentic.config.json`, `SDLC.md` and `CODE_REVIEW.md` in the same PR; a job rename updates branch protection in the same change, otherwise every PR stays blocked waiting for a check that never reports.

## Not protected

Internal modules of `@csa/app` (services, DTO shapes consumed only by its own pages, `server/` helpers), test helpers in `test/`, and anything under `.ai/` may change freely as long as the gate passes — DTOs are an internal contract between a service and its pages, changed together.
