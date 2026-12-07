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
| Framework | Latest **Next.js** (App Router, Turbopack, `cacheComponents`) + **React** + **TypeScript** (strict, kept `<6.1` — see below) |
| Database | **PostgreSQL** (local: `docker-compose.yml`) |
| Data access | **MikroORM** (`@mikro-orm/postgresql`) — entities, migrations, seeders, connection pooling |
| Dependency injection | **Awilix** (PROXY injection mode, strict) |
| Frontend (public) pages | **Tailwind CSS** (plain utilities) |
| Backend (admin) pages | **shadcn/ui** (on Tailwind), components live in `@csa/ui` |
| Monorepo | **npm workspaces** (`packages/*`), one root `package-lock.json` |
| Validation | **Zod 4** — every external input and the environment |
| Forms | React `useActionState` + Zod (server-side validation) + shadcn `Field` on admin pages (add it with the shadcn CLI with the first form); no form library by default |
| Logging | **pino** (structured JSON) |
| Lint | **ESLint** + `eslint-config-next` + type-aware **typescript-eslint** rules + **eslint-plugin-boundaries** |
| Unit tests | **Vitest** + `@vitest/coverage-v8` (100 % gate), **Testing Library** + **jsdom** for components |
| Integration tests | **Vitest** + **Testcontainers** (`@testcontainers/postgresql`) + **agent-browser** against the production build |
| CI | **GitHub Actions**, **Node.js 22** (`.github/workflows/ci.yml`) |

Do not add another ORM/query builder, DI library, CSS framework, component library or test framework without agreeing it first (and updating this file). Any new runtime dependency is agreed first and named in the spec that needs it, together with what was considered instead. A form may use react-hook-form only when it has dynamic field arrays or heavy client-side interaction, and only after agreeing it for that form.

**TypeScript version:** keep `typescript` at `>=5.9.3 <6.1.0`. typescript-eslint and `eslint-config-next` support only `<6.1.0`; TypeScript 7 is `latest` on npm, so never run a bare `npm i typescript@latest`.

## Monorepo layout

```
packages/
├── app/   @csa/app   Next.js application — composition root
│   ├── src/app/(site)/         FRONTEND pages, own root layout, plain Tailwind (globals.css)
│   ├── src/app/(admin)/admin/  BACKEND pages, own root layout, shadcn/ui (@csa/ui/globals.css)
│   ├── src/instrumentation.ts  validates env at start; logs unhandled errors (onRequestError)
│   └── src/server/             server-only code: container.ts (Awilix), env.ts, logger.ts,
│                               actions/define-action.ts, services/
├── core/  @csa/core  reusable, framework-agnostic: domain types/enums, errors, DI helpers
├── db/    @csa/db    data management: MikroORM config, entities, migrations, seeders
└── ui/    @csa/ui    reusable UI: shadcn/ui components, cn(), shadcn theme (globals.css)
test/                 shared test helpers (server-only stub, DOM setup, fixtures, Server Component renderer)
scripts/              root tooling in TypeScript run by Node type stripping (setup.mjs + setup/: `npm run setup`)
vitest.config.mts     test projects: unit, unit-dom, integration; coverage gate
.github/workflows/    CI
```

### Package rules

- **Dependency direction:** `app → core, db, ui`; `db → core`; `core` and `ui` depend on no internal package. Never import `app` from another package, never import `db` from `ui` or `core`.
- **`core`** must not import Next.js, React or MikroORM. Domain vocabulary (e.g. `SolutionStage`, `ApprovalStatus`, `SolutionElementKind`) is defined here as `const` objects + union types and reused everywhere.
- **`db`** owns everything MikroORM: entities, `createOrmConfig()`, `initOrm()`, migrations, seeders. Other packages never configure the ORM themselves.
- **`ui`** holds presentational components only — no data fetching, no server code.
- **`app`** wires things together: DI registrations, application services, pages, route handlers, server actions.
- Packages are consumed **as TypeScript source** (no build step): each package's `exports` points at `src/`. Turbopack transpiles workspace packages automatically.
- Internal dependencies are declared as `"@csa/<name>": "*"`. Add dependencies to the package that uses them: `npm install <pkg> -w @csa/<name>`. Shared dev tooling (TypeScript, ESLint) lives in the root `package.json`.
- Shared compiler settings: `tsconfig.base.json`; each package extends it (the root `tsconfig.json` covers only `vitest.config.mts`, `test/` and `scripts/`). One ESLint config for all packages: the root `eslint.config.mjs` (Next.js rules, type-aware rules, package and layer boundaries). Do not add per-package ESLint configs.

## Data layer (MikroORM)

- Define entities with **`defineEntity` + `setClass`** (no decorators, no `reflect-metadata`), one entity per file in `packages/db/src/entities/`, and add it to the explicit `entities` array in `entities/index.ts` (no folder globbing — it must work inside the Next.js bundle).
- Primary keys are UUIDs generated in the app (`p.uuid().primary().onCreate(() => randomUUID())`). Index foreign keys (`.index()`). Enums use native PostgreSQL enums (`.nativeEnumName(...)`) with values from `@csa/core`.
- **Schema changes only via migrations:** change the entity → `npm run db:migration:create` → review the generated file in `packages/db/src/migrations/` → `npm run db:migrate`. Never use `schema:update` against shared databases, never edit an applied migration.
- Seeders live in `packages/db/src/seeders/` (`DatabaseSeeder` is the default) and must be idempotent. The CLI loads every file in the migrations and seeders folders except `*.d.ts` and `*.test.ts` (`glob` in `mikro-orm.config.ts`) — keep that exclusion, colocated tests live there.
- Connection settings come from env (`DATABASE_URL`, `DB_POOL_MIN`, `DB_POOL_MAX`, `DB_DEBUG`) via the single root `.env` (template: `.env.example`), loaded by both `packages/app/next.config.ts` and the MikroORM CLI config, and validated by `packages/db/src/env.ts`. Never commit `.env`.
- Migrator/SeedManager are registered only in the CLI config (`packages/db/src/mikro-orm.config.ts`); the app runtime uses `initOrm()`.
- `@mikro-orm/*` packages are listed in `serverExternalPackages` in `next.config.ts` — keep that list in sync when adding MikroORM packages.

## Dependency injection (Awilix)

- The container is created with `createDiContainer()` from `@csa/core` (PROXY mode: constructors receive one cradle object, e.g. `constructor({ em }: { em: EntityManager })`).
- Composition root: `packages/app/src/server/container.ts` (`import "server-only"`). Register everything there and extend the `Cradle` type.
- Lifetimes: `orm` is a **singleton** (one connection pool per process, cached on `globalThis` for dev HMR). `em` is **scoped** — a fresh `orm.em.fork()` per request. `logger` is the root logger in the root container and a child logger with a `requestId` in each request scope. Application services are `asClass(...).scoped()`.
- Infrastructure a service needs (`logger`, later a clock or adapters for external systems) is registered in the container and received through the cradle. A service never constructs another service and never imports a stateful singleton module (e.g. `server/logger.ts`).
- In server components / route handlers / server actions get services from a request scope: `const { solutionService } = (await createRequestScope()).cradle;`. Never use the global `orm.em` directly.
- Services return plain serializable objects (DTOs) to React components — never pass entities to client components.

## UI and pages

- **Frontend pages** (public, vendor-facing) live under `src/app/(site)/` and use plain Tailwind utilities.
- **Backend pages** (admin / approval panel) live under `src/app/(admin)/admin/` and use shadcn/ui components imported from `@csa/ui/components/<name>`.
- The two route groups have **separate root layouts** so their styles never mix (navigating between them is a full page load — expected).
- Add shadcn components from inside `packages/ui`: `cd packages/ui && npx shadcn@latest add <component>`. Check the result: imports of the helper must be `@csa/ui/lib/utils` (the CLI once mis-resolved this to the unrelated npm package `cn`).
- With `cacheComponents`, data read from the database is request-time data: call `await connection()` in the data-reading component and wrap it in `<Suspense>`.

## Architecture and design patterns

Source: spec `.ai/specs/implemented/2026-12-06-engineering-standards.md` (sections 4–5).

### Layers

Each layer may call only the layers below it. Package and layer imports are enforced by `eslint-plugin-boundaries`.

| Layer | Location | Responsibility | Must not |
| --- | --- | --- | --- |
| Presentation | `packages/app/src/app/**`, `packages/ui` | Pages, layouts, client components, form UI | Import `@csa/db` or the `em`; contain business rules |
| Transport | `packages/app/src/app/**/actions.ts`, `route.ts` | Parse input, call one service method, map the result, revalidate, redirect | Contain business rules or queries |
| Application | `packages/app/src/server/services/` | Use cases: authorize, load, apply domain rules, persist in one transaction, return DTOs | Return entities; read cookies, headers or `process.env` |
| Domain | `packages/core/src/` | Vocabulary, input schemas, workflow and authorization rules, errors — pure TypeScript | Import Next.js, React or MikroORM; perform I/O |
| Persistence | `packages/db/src/` | Entities, migrations, seeders, ORM configuration | Contain use-case logic |

The application layer is the Next.js "Data Access Layer": server-only, performs authorization, returns DTOs. Every file in `packages/app/src/server/` starts with `import "server-only"`.

### Request lifecycle

A Server Component or action calls `createRequestScope()`; the scope holds a fresh `em` fork and a child `logger`. Services get what they need from the cradle and never read the session, cookies or headers themselves. A component that creates a request scope sits inside `<Suspense>`. (Resolving the signed-in **actor** once per request scope comes with the auth spec; its fields depend on the open tenancy and role questions.)

### Application services

- One service per aggregate or use-case group: `server/services/<name>-service.ts`. One public method per use case, named with a verb.
- Order inside a use case: **authorize → load → check domain rules → mutate → flush**. Each mutating method runs in one `em.transactional()` call with one flush.
- Read methods return DTOs. A list that can grow without bound is paginated.
- Mapping is explicit, in a `toXxxDto(entity)` function next to the service (DTO types are named `XxxDto`). No `toPOJO()`, no spreading entities. A field the caller may not see is omitted in the mapper, not hidden in the UI.

### Validation

- Every external input (form data, route params, search params, env) is parsed with a Zod schema before use.
- Input schemas live in `@csa/core` and are the single definition; types are inferred from them. Schema names are camelCase + `Schema`.
- Database constraints remain the final guard.

### Server actions

- Every action is created with `defineAction` (`server/actions/define-action.ts`) in a colocated `actions.ts`, and returns an `ActionResult` (`@csa/core`):

  ```ts
  "use server";
  export const doSomething = defineAction({
    schema: doSomethingSchema, // from @csa/core
    handler: async (input, { cradle }) => {
      await cradle.someService.doSomething(input);
      updateTag(cacheTags.something(input.id));
    },
  });
  ```

- The wrapper creates the request scope, parses the input (a `FormData` or an object), calls the handler, turns a thrown `DomainError` into `{ ok: false, code, message }` and lets every other error propagate to `error.tsx`. Its signature fits `useActionState(action, null)`; elsewhere call `action(null, input)`.
- An action is a public HTTP endpoint: authentication and authorization happen on every call, in the service. A check on the page does not protect it. (The wrapper will also reject a missing actor once authentication exists.)
- Call revalidation before `redirect()` (it throws). Do not run actions in parallel from the client.

### Errors

- Expected errors (validation, not found, forbidden, conflict) are subclasses of `DomainError` (`@csa/core`) with a stable `code`; their message is safe to show. Anything else is unexpected: the user sees a generic message with the `digest`, details go to the log.
- Services throw; translation to UI happens once, in the action wrapper or the page.
- Route segments with data have `error.tsx` (and `not-found.tsx` where relevant); the app has one `global-error.tsx`.
- Never catch an error only to log it and continue.

### Authentication and authorization

- Local accounts for every user; no SSO, Entra ID / Active Directory, OIDC or SAML. Do not add identity-provider integrations or design data around an external directory. The auth library, roles and account management are decided in the auth spec.
- Authorization rules live in one module of `@csa/core` as pure functions of `(actor, resource)`. Scope (client / project / vendor) is part of authorization: a service never returns or changes data outside the actor's scope.
- The real check is in the service method, always. Pages redirect when there is no actor and call `notFound()` for resources the actor may not see. `proxy.ts` may only do optimistic cookie-presence redirects (no database access, never the only check). Layouts do not perform checks.
- Session cookies: `httpOnly`, `secure`, `sameSite: "lax"`, minimal payload.

### Workflow and stage rules

The rules that say which change is allowed — and the stage-dependent rules (POC / MVP / Production) — live in one module of `@csa/core`, as data or pure functions. Services ask that module; they do not encode transitions themselves. The mechanism is chosen once discovery defines the workflow.

### Caching and rendering

- Default is dynamic: a component that reads the database calls `await connection()` and sits inside `<Suspense>`.
- `'use cache'` always comes with explicit `cacheLife()` and `cacheTag()`. It must not hold data that depends on the actor or a client / project scope unless the scope is an explicit argument. No emails or secrets in cache keys or tags.
- After a mutation: `updateTag(tag)` when the user must see their own change at once; `revalidateTag(tag, "max")` for background refresh (the one-argument form is deprecated).
- Cache tag strings are built only in `server/cache-tags.ts` (create it with the first tag).
- Fix "Uncached data was accessed outside of `<Suspense>`" at the boundary, not with `export const instant = false`.

## Coding standards

Source: spec `.ai/specs/implemented/2026-12-06-engineering-standards.md` (section 6). Rules marked *(lint)* are enforced by `npm run lint`.

### TypeScript

- `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax` (in `tsconfig.base.json`).
- No `any` *(lint)*, no non-null assertion `!` *(lint)*, no `as` casts except at a validated boundary with a comment.
- No TypeScript `enum`: `const` object + union type.
- Switches over a union are exhaustive *(lint)*.
- Exported functions declare their return type (Next.js page / layout components excepted).
- Named exports; default exports only where Next.js requires them. No barrel files except each package's public `index.ts`.
- Every promise is awaited, returned or explicitly discarded with `void` *(lint)*. Type-only imports use `type` *(lint)*.

### Naming and files

- Files kebab-case (`solution-service.ts`); entity files PascalCase, one entity per file; React components PascalCase exports in kebab-case files.
- Types and classes PascalCase; functions and variables camelCase; booleans start with `is` / `has` / `can`.
- Database tables and columns snake_case (MikroORM default).
- Comments explain why, not what.

### React and Next.js

- Server Components by default; `"use client"` on the smallest leaf that needs it.
- Client components never read data and never import `server/`, `@csa/db` or `server-only` *(lint)*; they receive DTOs as props and call actions.
- View state that should survive a reload (filters, sort, page) lives in the URL.
- Every `<Suspense>` has a fallback shaped like the final layout.
- `typedRoutes` is on: links are type-checked.
- No `useEffect` for loading data or deriving state from props.

### Styling and UI

- Public pages: plain Tailwind. Admin pages: shadcn/ui from `@csa/ui`. Do not mix.
- Theme tokens instead of hard-coded colours; variants with `cva`; class merging with `cn()`.
- Accessibility: semantic elements, labelled controls, visible focus, keyboard-operable flows; status is not conveyed by colour alone.

### Database

- Integrity lives in the database: NOT NULL, unique constraints, foreign keys with an explicit delete rule.
- Always state `populate` explicitly (type loaded entities with `Loaded<…>`); no lazy loading in a loop.
- One flush per use case, inside `em.transactional()`. Raw SQL only with bound parameters. Review every generated migration by reading its SQL.

### Security

- Authorization and scope checks in services; validation at every boundary.
- Secrets and settings come only from environment variables, validated at start and read only in `packages/app/src/server/env.ts` and `packages/db/src/env.ts` *(lint: `process.env` is forbidden elsewhere)*. Exceptions: `next.config.ts` (loads `.env`), `process.env.NEXT_RUNTIME` in `instrumentation.ts`, and the integration test harness (`packages/app/tests/integration/global-setup.ts`). Unit tests set variables with `vi.stubEnv`.
- Never log secrets, session tokens or full request bodies.
- Baseline security headers are set in `next.config.ts` `headers()`. A strict Content-Security-Policy is a separate, later decision.

### Logging

- Services log through `logger` from the cradle (a child logger with `requestId`). No `console.*` *(lint)*.
- Expected `DomainError`s are not logged at `error` level.
- Unhandled server errors are logged once, with their `digest`, by `onRequestError` in `instrumentation.ts`; `error.tsx` files do not log.

## Testing

Source: spec `.ai/specs/implemented/2026-12-06-ci-and-testing.md`; principles from `.ai/specs/implemented/2026-12-06-engineering-standards.md` section 7.1 (P19). These rules are binding.

### Coverage rule

- **Every new feature and every change ships with unit tests that keep coverage at 100 %** — statements, branches, functions and lines — for `packages/*/src/**` and `scripts/**/*.ts` (the plain-JS entry `scripts/setup.mjs` holds only the Node version gate). `npm run test:coverage` fails below 100 %, and so does the CI `unit` job.
- Write the tests together with the code, in the same commit. Untested code is not done.
- Do not lower the thresholds, add coverage exclusions or use `/* v8 ignore */` comments to reach 100 %. The only exclusion is generated migrations (run by the integration setup). Another exclusion needs agreement and a comment with the reason in `vitest.config.mts`.
- If code cannot be covered without contortions, change the design (inject the dependency, split the function) instead of skipping it.

### Kinds of tests

| Kind | Where | Runs with |
| --- | --- | --- |
| Unit (`*.test.ts`, node) | Next to the source file in `packages/*/src/` or `scripts/` | `npm test`, `npm run test:coverage` |
| Unit, components (`*.test.tsx`, jsdom) | Next to the component | same |
| Integration | `packages/app/tests/integration/*.test.ts` | `npm run test:integration` |

- **Unit tests** need no database, network or browser. Replace only true externals: the database (an ORM from `initOrm()` connects lazily, so entities can be created and `onCreate` hooks run with `em.getUnitOfWork().computeChangeSets()`; spy on the `em` query method), the DI container for pages and actions (`vi.mock("@/server/container")`), `next/server` `connection()`, `next/font`. Never mock the module under test.
- Client and synchronous components: Testing Library (`render`, `screen`, queries by role and text). **Async Server Components**: `renderServerComponent()` from `test/render-server-component.ts` (Testing Library cannot render them). Components that render `<html>` (layouts, `global-error.tsx`): `renderToStaticMarkup`.
- **Integration tests** run against the production build (`npm run build` first) and an ephemeral PostgreSQL started by Testcontainers (Docker required), migrated and seeded through the MikroORM CLI. Pages are driven with **agent-browser** through `tests/integration/browser.ts`. Before the first local run: `npx agent-browser install`. Every page a test visits is captured with `browser.screenshot("NN-name")` once its content has loaded (full-page PNG in `test-results/screenshots/`, git-ignored, emptied at the start of each run); a missing screenshot fails the test. Every user-visible flow (new page, form, navigation) gets an integration test; database behaviour that a unit test cannot show (queries, ordering, constraints) is tested there too.
- Pure rules in `@csa/core` (authorization, workflow, schemas) are tested for the allowed and the denied case. Each service use case is tested for success, for an actor who is not allowed, and for its main domain failure.
- A bug fix starts with a test that reproduces the bug.
- Tests are deterministic: time and randomness that affect outcomes are injected. Test data is fictional.
- Test files follow the same lint and type rules as source code.

### CI

`.github/workflows/ci.yml` runs on every pull request (and on pushes to `main`) with Node.js 22. Jobs: `Lint and typecheck`, `Unit tests (100% coverage)`, `Build`, `Integration tests`. Every run, passed or failed, uploads the artifacts `coverage` (HTML report) and `integration-screenshots` (visual evidence of each visited page), kept 7 days. Branch protection on `main` enforces this (set 2026-12-06, also for admins): changes land only through a pull request, all four jobs are required checks from GitHub Actions, and the branch must be up to date with `main`; no force pushes or deletion. The required checks match the job `name:` values — renaming a job in `ci.yml` means updating branch protection in the same change, or every PR stays blocked waiting for a check that never reports.

## Example and seed data

Use **only fictional** company, vendor and project names (and `.example` domains) in seeds, tests, docs and examples — e.g. "Bluefjord Logistics", "Nimbus Forge Ltd.", "Atlas Ledger". Never use real customer, vendor or project names or real personal data.

## Commands

| Command | What it does |
| --- | --- |
| `npm run setup` | Idempotent local setup: prerequisites, `npm install`, `.env`, PostgreSQL, migrations, seed; skips steps already done |
| `npm run dev` / `build` / `start` | Next.js app (`@csa/app`) |
| `npm run lint` / `npm run typecheck` | All workspaces |
| `npm test` | Unit tests |
| `npm run test:coverage` | Unit tests with the 100 % coverage gate (what CI runs) |
| `npm run test:integration` | Integration tests: Testcontainers PostgreSQL + production build + agent-browser (needs Docker and `npm run build`) |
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
- **Verify, don't assume.** Every change needs a feedback loop that proves it works: beyond `lint`/`build`, exercise the changed behaviour (run `npm run dev` and check the page/flow, run the unit and integration tests). Report what was verified and how; say plainly if something could not be verified.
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
- **Agent pipeline runs** (`om-*` skills, configured in `.ai/agentic.config.json` with `paths.runs: .ai/runs`): the execution plan `om-auto-create-pr` writes (`.ai/runs/YYYY-MM-DD-slug.md`) or the run folder of `om-auto-create-pr-loop` (`.ai/runs/YYYY-MM-DD-slug/PLAN.md`) **is** the task journal — do not create a second file for the same task. It still carries the header above (goals, spec link, `Status:`) and a log entry per commit.

### Lessons (`.ai/lessons.md` + `.ai/lessons/`)

- **After every correction from the user** (wrong approach, convention violated, mistake repeated), record a lesson so it is not repeated; if it is a general rule, also update this file.
- After fixing a bug, hitting a pitfall, or learning anything worth remembering long-term, add a line to the index in `.ai/lessons.md` and (when it needs more than one sentence) a detail file `.ai/lessons/YYYY-MM-DD-slug.md`. Formats are described in `.ai/lessons.md`.
- Append only; do not rewrite history. Supersede wrong lessons with a new one.
- Commit lessons together with the change that produced them.

### Checklist before every commit

- [ ] Run journal exists and is updated with an entry for this commit (header status correct).
- [ ] Spec moved to `implemented/` if the work completed it.
- [ ] Lessons recorded if anything non-obvious was learned.
- [ ] New and changed code has unit tests; `npm run test:coverage` passes at 100 %.
- [ ] `npm run lint` and `npm run typecheck` (and `npm run build` + `npm run test:integration` when pages, flows or the database changed) pass, and the changed behaviour was actually exercised (for DB changes: migration applied to a local database).
