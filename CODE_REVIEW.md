# Code review rules

Review rules for Cloud Solution Approval. `om-code-review` (and therefore `om-auto-review-pr`) applies this file automatically; human reviewers use the same list. The binding source of every rule below is `AGENTS.md` (and the specs it cites in `.ai/specs/implemented/`) — when the two disagree, `AGENTS.md` wins and this file is fixed in the same PR.

## Review priorities

1. **Correctness** — the change does what the ticket/spec says, including unhappy paths; no behaviour contradicts an active spec in `.ai/specs/`.
2. **Security and scope** — every external input is validated, authorization happens in the service, no data leaves the actor's scope, no secrets in code, logs or cache keys.
3. **Contracts** — nothing listed in `BACKWARD_COMPATIBILITY.md` changes without its required path (migration, deprecation, coordinated update).
4. **Architecture** — layers, package boundaries and DI rules hold (lint enforces part of this; the reviewer checks the rest).
5. **Tests and evidence** — 100 % unit coverage kept honestly; integration tests and screenshots for user-visible flows.
6. **Process** — run journal, lessons and spec moves are in the same commit as the change.

## Repo-specific checks

### Provisional scope

- [ ] The change does not build new features on the provisional domain model (`Vendor`/`Solution`/`SolutionElement`), the `ApprovalStatus` values, or the `(site)`/`(admin)` audience split as if they were final product decisions (`AGENTS.md` → "Provisional until product discovery"). Product decisions (tenancy, roles, workflow shape) appear only when a spec or `README.md` records them.

### Packages and layers

- [ ] Dependency direction holds: `app → core, db, ui`; `db → core`; `core` and `ui` import no internal package; nothing imports `@csa/app`.
- [ ] `@csa/core` imports no Next.js, React or MikroORM and performs no I/O.
- [ ] `@csa/ui` contains presentational components only (no data fetching, no server code); shadcn helper imports point at `@csa/ui/lib/utils`, not the npm package `cn`.
- [ ] Presentation (`src/app/**`) never imports `@csa/db` or uses the `em`; actions/route handlers contain no business rules or queries.
- [ ] Every file under `packages/app/src/server/` starts with `import "server-only"`.
- [ ] New dependencies are added to the package that uses them and were agreed and named in a spec (no new ORM, DI library, CSS framework, component library or test framework). `typescript` stays `>=5.9.3 <6.1.0`.

### Services, DI and data

- [ ] Services are registered in `server/container.ts` (`asClass(...).scoped()`), receive dependencies through the cradle, never construct another service or import a stateful singleton (e.g. `server/logger.ts`).
- [ ] Callers obtain services from `createRequestScope()`; the global `orm.em` is never used.
- [ ] Use-case order is authorize → load → check domain rules → mutate → flush; each mutating method runs in one `em.transactional()` with one flush.
- [ ] Services return DTOs built by an explicit `toXxxDto()` mapper — no entities, `toPOJO()` or spread entities cross into components; fields the caller may not see are omitted in the mapper.
- [ ] `populate` is explicit (`Loaded<…>`); no lazy loading in a loop; unbounded lists are paginated.
- [ ] Entities use `defineEntity` + `setClass`, UUID PKs generated in the app, indexed FKs, native enums with values from `@csa/core`, and are added to the explicit `entities` array.
- [ ] Schema changes come with a generated migration whose SQL was read; applied migrations are never edited; seeders stay idempotent; the `!(*.d|*.test).{js,ts}` glob in `mikro-orm.config.ts` is kept.
- [ ] Integrity lives in the database: NOT NULL, unique constraints, foreign keys with an explicit delete rule. Raw SQL uses bound parameters only.

### Validation, actions and errors

- [ ] Every external input (form data, route params, search params, env) is parsed with a Zod 4 schema defined once in `@csa/core` (camelCase + `Schema`, types inferred).
- [ ] Server actions use `defineAction` in a colocated `actions.ts`, return `ActionResult`, and revalidate before `redirect()`.
- [ ] Expected failures are `DomainError` subclasses with a stable `code` and a safe message; nothing catches an error only to log and continue; expected `DomainError`s are not logged at `error`.
- [ ] Route segments with data have `error.tsx` (and `not-found.tsx` where relevant); `error.tsx` files do not log.

### Next.js and React

- [ ] Code follows the installed Next.js version's docs (`node_modules/next/dist/docs/`), not older conventions; deprecation notices are heeded.
- [ ] Database-reading components call `await connection()` and sit inside `<Suspense>` with a layout-shaped fallback; "uncached data outside Suspense" is fixed at the boundary, never with `export const instant = false`.
- [ ] `'use cache'` always has explicit `cacheLife()` and `cacheTag()`, holds no actor/scope-dependent data unless the scope is an argument, and tag strings come only from `server/cache-tags.ts`. Mutations use `updateTag` or the two-argument `revalidateTag(tag, "max")`.
- [ ] `"use client"` sits on the smallest leaf; client components never read data or import `server/`, `@csa/db` or `server-only`; no `useEffect` for loading data or deriving state.
- [ ] Public pages (`(site)`) use plain Tailwind; admin pages (`(admin)/admin`) use shadcn/ui from `@csa/ui`; the two are not mixed. Theme tokens instead of hard-coded colours.
- [ ] Accessibility: semantic elements, labelled controls, visible focus, keyboard-operable flows; status not conveyed by colour alone.

### TypeScript and style

- [ ] No `any`, no non-null `!`, no `as` except at a validated boundary with a comment; no TypeScript `enum`; exhaustive switches; exported functions declare return types.
- [ ] Named exports (default only where Next.js requires); no barrel files except each package's `index.ts`; kebab-case files, PascalCase entity files.
- [ ] `process.env` is read only in `packages/app/src/server/env.ts`, `packages/db/src/env.ts` and the documented exceptions; no `console.*` (use the cradle `logger`); no secrets, tokens or full request bodies in logs.
- [ ] Seeds, tests and docs use fictional names and `.example` domains only.

### Tests

- [ ] New and changed code ships with unit tests in the same commit; `npm run test:coverage` stays at 100 % without new exclusions, lowered thresholds or `/* v8 ignore */`.
- [ ] Core rules are tested for allowed and denied cases; each service use case for success, a disallowed actor and its main domain failure; a bug fix starts with a reproducing test.
- [ ] Async Server Components are tested with `renderServerComponent()`; layouts with `renderToStaticMarkup`; the module under test is never mocked.
- [ ] Every user-visible flow has an integration test (agent-browser against the production build) that captures `browser.screenshot("NN-name")` for each visited page; browser selectors are scoped to `main`.
- [ ] Tests are deterministic (time and randomness injected).

### CI and process

- [ ] Renaming a job in `.github/workflows/ci.yml` updates branch protection in the same change (required checks match the job `name:`).
- [ ] The commit includes its `.ai/runs/` journal entry (and the journal file with header in the task's first commit), lessons for anything non-obvious, and moves a completed spec to `implemented/` with `git mv`.
- [ ] Changes `next dev` made to `packages/app/AGENTS.md` are committed, not reverted.

## Validation gate

The PR must pass, in order: `npm run lint`, `npm run typecheck`, `npm run test:coverage`, `npm run build` (configured in `.ai/agentic.config.json`). CI additionally requires `Integration tests (Testcontainers + agent-browser)`; run `npm run test:integration` locally when pages, flows or the database change.

## Severity guidance

| Severity | Use for | Effect |
| --- | --- | --- |
| **blocker** | Security or scope leak, missing authorization in a service, unvalidated external input, edited applied migration or data loss risk, broken contract from `BACKWARD_COMPATIBILITY.md` without its path, coverage below 100 % or coverage gamed with exclusions, failing gate or required check | `changes-requested`; must be fixed before merge |
| **major** | Layer/package boundary violation, entity leaking to a component, missing tests for a use case or flow, missing `<Suspense>`/`connection()` around DB reads, product decision built on a provisional model, missing run journal entry | `changes-requested` |
| **minor** | Naming, comment quality, small duplication, a11y polish, fallback not shaped like the final layout | Approve with comments; may be deferred to a follow-up |
| **nit** | Pure style preference not covered by lint | Optional |

A `risk-high` change (auth, sessions, data scoping, schema migrations, shared contracts — see `SDLC.md`) without the evidence `SDLC.md` requires is a blocker unless a maintainer waives it on the PR.
