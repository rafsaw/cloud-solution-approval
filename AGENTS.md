# AGENTS.md — Cloud Solution Approval

Cloud Solution Approval is a standalone framework for reviewing and approving cloud solutions proposed by vendors (see `README.md`). These rules are binding for every coding agent and contributor.

## Provisional until product discovery

The detailed product scope (features, roles, workflow, tenancy) will be defined in a separate discovery step (see "Product scope" in `README.md`). Until then the following are **provisional** — a technical vertical slice, not product decisions. Do not build new features on the assumption that they are final, and do not treat them as requirements:

- **The current domain model** (`Vendor` 1—n `Solution` 1—n `SolutionElement`). It does not yet model clients (business units) or projects.
- **The `ApprovalStatus` values** (`pending` / `approved` / `rejected`) and the fact that a status sits on both the solution and each element. The workflow shape is not decided.
- **The route-group descriptions** below: `(site)` as "public, vendor-facing" and `(admin)` as "admin / approval panel". The split into two route groups with separate layouts and styling is a technical rule; which users use which pages, and what is reachable without signing in, is not decided.

## Next.js version notice

The Next.js app lives in `packages/app`. Its `next dev` maintains a managed block in **`packages/app/AGENTS.md`** ("This is NOT the Next.js you know") — read it. This Next.js version has breaking changes compared to your training data: **read the relevant guide in `node_modules/next/dist/docs/` (hoisted to the repo root) before writing any Next.js code**, and heed deprecation notices. Commit changes `next dev` makes to `packages/app/AGENTS.md`.

## Tech stack (fixed — do not substitute)

| Concern | Choice |
| --- | --- |
| Framework | Latest **Next.js** (App Router, Turbopack, `cacheComponents`) + **React** + **TypeScript** (strict) |
| Database | **PostgreSQL** (local: `docker-compose.yml`) |
| Data access | **MikroORM** (`@mikro-orm/postgresql`) — entities, migrations, seeders, connection pooling |
| Dependency injection | **Awilix** (PROXY injection mode, strict) |
| Frontend (public) pages | **Tailwind CSS** (plain utilities) |
| Backend (admin) pages | **shadcn/ui** (on Tailwind), components live in `@csa/ui` |
| Monorepo | **npm workspaces** (`packages/*`), one root `package-lock.json` |

Do not add another ORM/query builder, DI library, CSS framework or component library without agreeing it first (and updating this file).

## Monorepo layout

```
packages/
├── app/   @csa/app   Next.js application — composition root
│   ├── src/app/(site)/         FRONTEND pages, own root layout, plain Tailwind (globals.css)
│   ├── src/app/(admin)/admin/  BACKEND pages, own root layout, shadcn/ui (@csa/ui/globals.css)
│   └── src/server/             server-only code: container.ts (Awilix), services/
├── core/  @csa/core  reusable, framework-agnostic: domain types/enums, errors, DI helpers
├── db/    @csa/db    data management: MikroORM config, entities, migrations, seeders
└── ui/    @csa/ui    reusable UI: shadcn/ui components, cn(), shadcn theme (globals.css)
```

### Package rules

- **Dependency direction:** `app → core, db, ui`; `db → core`; `core` and `ui` depend on no internal package. Never import `app` from another package, never import `db` from `ui` or `core`.
- **`core`** must not import Next.js, React or MikroORM. Domain vocabulary (e.g. `SolutionStage`, `ApprovalStatus`, `SolutionElementKind`) is defined here as `const` objects + union types and reused everywhere.
- **`db`** owns everything MikroORM: entities, `createOrmConfig()`, `initOrm()`, migrations, seeders. Other packages never configure the ORM themselves.
- **`ui`** holds presentational components only — no data fetching, no server code.
- **`app`** wires things together: DI registrations, application services, pages, route handlers, server actions.
- Packages are consumed **as TypeScript source** (no build step): each package's `exports` points at `src/`. Turbopack transpiles workspace packages automatically.
- Internal dependencies are declared as `"@csa/<name>": "*"`. Add dependencies to the package that uses them: `npm install <pkg> -w @csa/<name>`. Shared dev tooling (TypeScript, ESLint) lives in the root `package.json`.
- Shared compiler settings: `tsconfig.base.json`; each package extends it. Library packages share the root `eslint.config.mjs`; `packages/app` has its own (Next.js rules).

## Data layer (MikroORM)

- Define entities with **`defineEntity` + `setClass`** (no decorators, no `reflect-metadata`), one entity per file in `packages/db/src/entities/`, and add it to the explicit `entities` array in `entities/index.ts` (no folder globbing — it must work inside the Next.js bundle).
- Primary keys are UUIDs generated in the app (`p.uuid().primary().onCreate(() => randomUUID())`). Index foreign keys (`.index()`). Enums use native PostgreSQL enums (`.nativeEnumName(...)`) with values from `@csa/core`.
- **Schema changes only via migrations:** change the entity → `npm run db:migration:create` → review the generated file in `packages/db/src/migrations/` → `npm run db:migrate`. Never use `schema:update` against shared databases, never edit an applied migration.
- Seeders live in `packages/db/src/seeders/` (`DatabaseSeeder` is the default) and must be idempotent.
- Connection settings come from env (`DATABASE_URL`, `DB_POOL_MIN`, `DB_POOL_MAX`, `DB_DEBUG`) via the single root `.env` (template: `.env.example`), loaded by both `packages/app/next.config.ts` and the MikroORM CLI config. Never commit `.env`.
- Migrator/SeedManager are registered only in the CLI config (`packages/db/src/mikro-orm.config.ts`); the app runtime uses `initOrm()`.
- `@mikro-orm/*` packages are listed in `serverExternalPackages` in `next.config.ts` — keep that list in sync when adding MikroORM packages.

## Dependency injection (Awilix)

- The container is created with `createDiContainer()` from `@csa/core` (PROXY mode: constructors receive one cradle object, e.g. `constructor({ em }: { em: EntityManager })`).
- Composition root: `packages/app/src/server/container.ts` (`import "server-only"`). Register everything there and extend the `Cradle` type.
- Lifetimes: `orm` is a **singleton** (one connection pool per process, cached on `globalThis` for dev HMR). `em` is **scoped** — a fresh `orm.em.fork()` per request. Application services are `asClass(...).scoped()`.
- In server components / route handlers / server actions get services from a request scope: `const { solutionService } = (await createRequestScope()).cradle;`. Never use the global `orm.em` directly.
- Services return plain serializable objects (DTOs) to React components — never pass entities to client components.

## UI and pages

- **Frontend pages** (public, vendor-facing) live under `src/app/(site)/` and use plain Tailwind utilities.
- **Backend pages** (admin / approval panel) live under `src/app/(admin)/admin/` and use shadcn/ui components imported from `@csa/ui/components/<name>`.
- The two route groups have **separate root layouts** so their styles never mix (navigating between them is a full page load — expected).
- Add shadcn components from inside `packages/ui`: `cd packages/ui && npx shadcn@latest add <component>`. Check the result: imports of the helper must be `@csa/ui/lib/utils` (the CLI once mis-resolved this to the unrelated npm package `cn`).
- With `cacheComponents`, data read from the database is request-time data: call `await connection()` in the data-reading component and wrap it in `<Suspense>`.

## Example and seed data

Use **only fictional** company, vendor and project names (and `.example` domains) in seeds, tests, docs and examples — e.g. "Bluefjord Logistics", "Nimbus Forge Ltd.", "Atlas Ledger". Never use real customer, vendor or project names or real personal data.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js app (`@csa/app`) |
| `npm run lint` / `npm run typecheck` | All workspaces |
| `npm run db:up` / `db:down` | Start / stop local PostgreSQL (Docker) |
| `npm run db:migration:create` | Generate a migration from entity changes |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Run `DatabaseSeeder` |

## AI workflow (mandatory)

All AI-related metadata lives in `.ai/`. Following the rules below is **required** for every agent and contributor.

```
.ai/
├── specs/                 Specifications for Spec-Driven Development (SDD)
│   ├── YYYY-MM-DD-slug.md   active specs
│   ├── implemented/         specs whose implementation is complete
│   └── archive/             abandoned / superseded / obsolete specs
├── runs/                  Task journals (one file per task)
│   └── YYYY-MM-DD-slug.md
├── lessons.md             Index of lessons learned (long-term memory)
└── lessons/               Detailed lessons: YYYY-MM-DD-slug.md
```

### Before starting any task

1. Read `.ai/lessons.md` (and the linked detail files relevant to the task).
2. Check `.ai/specs/` for a spec covering the task; if one exists, follow it.
3. Check `.ai/runs/` for an existing journal of this task. If found, read it and **continue in the same file** (also when taking over from another person or session).

### Working principles

- **Plan complex tasks first.** For anything non-trivial (multiple files, new feature, unclear approach) plan before coding (plan mode or a written plan) and get the plan agreed; for larger features capture it as a spec in `.ai/specs/`. If implementation goes sideways, stop and re-plan instead of pushing through.
- **Verify, don't assume.** Every change needs a feedback loop that proves it works: beyond `lint`/`build`, exercise the changed behaviour (run `npm run dev` and check the page/flow, run tests if present). Report what was verified and how; say plainly if something could not be verified.
- **Prefer the elegant fix.** If a fix turns out hacky, scrap it and re-implement cleanly with what you now know rather than layering patches.
- **Fix autonomously.** Given a bug report, failing lint/build or error log, investigate and fix it end-to-end without asking for step-by-step guidance; ask only when a decision is genuinely the user's.
- **Keep context clean.** Delegate broad searches and research to subagents; keep the main session focused on the task.
- **Automate repetition.** A workflow repeated more than a few times should become a committed skill/slash command (e.g. `.claude/commands/`).

### Specs (`.ai/specs/`)

- Naming: `YYYY-MM-DD-slug.md` (date = creation date, slug = lowercase-kebab-case).
- New specs go in `.ai/specs/`. When the implementation is complete, move the spec to `.ai/specs/implemented/`. Specs that are dropped or superseded go to `.ai/specs/archive/`. Keep the filename unchanged when moving (use `git mv`).
- Do not implement behaviour that contradicts a spec; if the spec is wrong or incomplete, update the spec first (or ask) and then implement.

### Run journals (`.ai/runs/`)

One file per task, updated incrementally.

- Create `.ai/runs/YYYY-MM-DD-slug.md` as part of the task's **first commit**. The date is the task's start date. **Never rename the file or create a new one for another session**, even if the work spans several days.
- Keep a **fixed header** at the top of the file: the task goals, a link to the specification (if one exists), and a line `Status: in-progress` or `Status: done`. Update the goals and status in this header. Set `done` only when the task is complete.
- For **every commit**, append a 2–5-line entry at the end of the same file: the date, what this commit covers, decisions or pitfalls encountered, and what remains to be done. Do not change earlier entries. Prepare the entry **before** committing and include it in the **same commit** as the changes it describes. Do not postpone logging until the end of the session.
- Use `.ai/runs/TEMPLATE.md.example` as the starting point.

### Lessons (`.ai/lessons.md` + `.ai/lessons/`)

- **After every correction from the user** (wrong approach, convention violated, mistake repeated), record a lesson so it is not repeated; if it is a general rule, also update this file.
- After fixing a bug, hitting a pitfall, or learning anything worth remembering long-term, add a line to the index in `.ai/lessons.md` and (when it needs more than one sentence) a detail file `.ai/lessons/YYYY-MM-DD-slug.md`. Formats are described in `.ai/lessons.md`.
- Append only; do not rewrite history. Supersede wrong lessons with a new one.
- Commit lessons together with the change that produced them.

### Checklist before every commit

- [ ] Run journal exists and is updated with an entry for this commit (header status correct).
- [ ] Spec moved to `implemented/` if the work completed it.
- [ ] Lessons recorded if anything non-obvious was learned.
- [ ] `npm run lint` and `npm run typecheck` (and `npm run build` when relevant) pass, and the changed behaviour was actually exercised (for DB changes: migration applied to a local database).
