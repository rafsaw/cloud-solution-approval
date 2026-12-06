# Engineering standards: tech stack, coding standards and design patterns

Date: 2026-12-06
Status: partly confirmed on 2026-12-06 — see section 11 for what is confirmed, deferred or not adopted. Confirmed items implemented on 2026-12-06 (section 13); deferred and "not now" items stay recorded here

## 1. Goal and scope

Propose the technical baseline for building Cloud Solution Approval (see `README.md`): additions to the fixed stack,
code structure, design patterns and coding standards.

- **In scope:** stack additions, architecture and design patterns, coding standards, general testing principles, local tooling.
- **Out of scope — product design.** Features, roles, tenancy, workflow shape and account management are decided in
  the product discovery step and in each feature's own spec (section 9). This document must not pre-decide them.
- **Out of scope — testing tools and CI.** Test tooling, the CI pipeline and branch protection are defined by a
  separate CI setup task (section 7.2).
- **Relationship to `AGENTS.md`:** `AGENTS.md` stays the binding rulebook. A confirmed item becomes binding only when
  the task that introduces it updates `AGENTS.md`.

### Status labels

Every section or row carries one of these labels.

| Label | Meaning |
| --- | --- |
| **Fixed** | Already stated in `AGENTS.md` or `README.md` |
| **Docs** | Required or recommended by the documentation of the fixed stack (mainly the Next.js docs bundled in `node_modules/next/dist/docs/`) |
| **Proposal** | A recommendation from this research. Adopted only if section 11 shows it as confirmed |
| **Open** | Product design. Decided in discovery or in the feature's own spec, not here |
| **CI task** | Decided by the separate CI setup task |

### How this was researched

- Next.js rules come from the docs bundled with the installed version (Next.js 16.5.0), not from memory.
- Library versions and peer ranges were read from the npm registry on 2026-12-06; library behaviour from official docs.
- Items that could not be verified are listed in section 8.

## 2. Product facts this spec relies on

All rows are **Fixed** (`README.md`, sections at the top and "Product scope").

| Product fact | Technical consequence |
| --- | --- |
| Vendors submit solution elements; the system shows what is approved and guides everyone through approval | Authenticated users with different rights; authorization on every read and write |
| Multiple clients (business units) and multiple projects; data and approvals are scoped per client / project, not only per vendor | Every query and every authorization check is scope-aware. The scoping model itself is **Open** (O1) |
| The stage (POC / MVP / Production) determines the required environments and how strict the approval process is | Stage-dependent rules are expressed as data or pure functions in one place, not as conditionals spread over services. Their content is **Open** (O2) |
| All users sign in with local accounts; no external identity provider at this stage | The application manages credentials itself. Details are **Open** (O4) |
| No payments. Cost estimation and integrations (cloud tenant, Azure DevOps / GitHub) come later | Nothing is built for them now. When they come, each external system sits behind an interface registered in the DI container |
| Detailed scope (features, roles, workflow) is defined in a separate discovery step | Sections 4–6 define how code is structured, not what the product does |

## 3. Tech stack

### 3.1 Baseline — Fixed

Next.js 16.5 (App Router, Turbopack, `cacheComponents`, `partialPrefetching`), React 19.3, TypeScript strict,
PostgreSQL, MikroORM 7.2 (`defineEntity`), Awilix 14, Tailwind CSS 4, shadcn/ui, npm workspaces.

### 3.2 Platform versions

| Item | Proposal | Reason |
| --- | --- | --- |
| Node.js | **Decided: stay on 22 for now**; the version is decided together with the CI setup task (P1). The original proposal was 26 LTS | Research facts for that task: 26 is Active LTS since 2026-10-28; Node 22 reaches end of life on 2027-04-30 |
| TypeScript | Stay on 5.9.x and constrain to `<6.1` (P2) | `typescript-eslint` 8.74 and `eslint-config-next` 16.5 both require `<6.1.0`. TypeScript 7 is `latest` on npm, so an unconstrained upgrade breaks linting |

### 3.3 Proposed additions — Proposal

`AGENTS.md` requires agreement before adding a library. Section 11 records which rows are confirmed; the others are not adopted.

| Concern | Proposal (version on 2026-12-06) | Why | Runner-up |
| --- | --- | --- | --- |
| Validation (P3) | **Zod 4** (4.6.7) | Used by the Next.js 16.5 forms and auth guides and by shadcn's form docs | Valibot (smaller, less ecosystem support) |
| Forms (P4) | **`useActionState` + Zod + shadcn `Field`** | The pattern in the Next.js forms guide; no extra dependency; the server is the only validator | react-hook-form 7.93, per form, when it has dynamic field arrays or heavy client-side interaction |
| Server action plumbing (P5) | **In-house `defineAction` wrapper** (section 5.4) | Small; fits `createRequestScope()` and one result type | next-safe-action 8.7 |
| Authentication library (P6) | **Better Auth** (1.7.29), local accounts only | Provides password hashing, sessions, sign-in rate limiting and account administration — security-sensitive code we would otherwise write and own | Hand-rolled (`argon2` + `iron-session` / `jose`, as in the Next.js auth guide): no adapter question (P7), but we own all of the above |
| Environment config (P8) | **Hand-rolled Zod schemas** | The MikroORM CLI also reads env and is not Next.js | `@t3-oss/env-nextjs` (Next-only; not updated since 2026-03) |
| Logging (P9) | **pino** (10.4.0) | Structured JSON; already on Next's built-in external-packages list | `console` |
| Lint (P10) | **typescript-eslint** (8.74) type-aware rules on the existing ESLint 10; **eslint-plugin-boundaries** (7.4.5) | Catches unawaited promises; turns the dependency-direction rule in `AGENTS.md` into a lint error | oxlint, Biome (type-aware rules still immature); dependency-cruiser |
| Formatting (P11) | **Prettier** (3.10) + `prettier-plugin-tailwindcss` | Deterministic output and class order | Biome formatter |
| Git hooks (P12) | **lefthook** (2.3.1) | One tool, one config file | husky + lint-staged; or no hooks |
| Dependency updates (P13) | **Renovate**, grouped, releases younger than 7 days held back | Workspace grouping; the delay limits exposure to compromised releases | Dependabot; or manual updates |

### 3.4 Not chosen here

| Concern | Status | Note |
| --- | --- | --- |
| Authorization mechanism (hand-written policy functions vs a library such as CASL 7) | **Open** (O3) | Depends on the roles and the scoping model. Only the placement rule in 5.6 is proposed |
| Workflow mechanism (transition table vs a state-machine library such as XState 5) | **Open** (O2) | Depends on the workflow shape, which discovery defines. Only the placement rule in 5.7 is proposed |
| Unit, integration, component and end-to-end test tools; CI system | **CI task** | Research input in 7.2 |
| Tables, URL state, email, background jobs, date library, tracing, error tracking | Not needed yet | Chosen by the feature spec that first needs one |

### 3.5 Considered and not proposed

| Item | Reason |
| --- | --- |
| Turborepo | Four source-only packages with no build step; nothing to cache |
| React Compiler (`reactCompiler`) | Off by default in 16.5; no measured need |
| `experimental.authInterrupts`, `experimental.taint`, `experimental.typedEnv` | Experimental in 16.5 |
| Client-side data libraries (SWR, TanStack Query, Redux, Zustand) | With the fixed stack, data is read in Server Components and changed by Server Actions |

## 4. Architecture — Proposal (P14)

### 4.1 Layers

Each layer may call only the layers below it. Package locations and dependency direction are **Fixed**; the
responsibilities column is the proposal.

| Layer | Location | Responsibility | Must not |
| --- | --- | --- | --- |
| Presentation | `packages/app/src/app/**`, `packages/ui` | Pages, layouts, client components, form UI | Import `@csa/db` entities or the `em`; contain business rules |
| Transport | `packages/app/src/app/**/actions.ts`, `route.ts` | Parse input, call one service method, map the result, revalidate, redirect | Contain business rules or queries |
| Application | `packages/app/src/server/services/` | Use cases: authorize, load, apply domain rules, persist in one transaction, return DTOs | Return entities; read cookies, headers or `process.env` |
| Domain | `packages/core/src/` | Vocabulary, input schemas, workflow rules, authorization rules, errors — pure TypeScript | Import Next.js, React or MikroORM; perform I/O |
| Persistence | `packages/db/src/` | Entities, migrations, seeders, ORM configuration | Contain use-case logic |

The application layer is the "Data Access Layer" that the Next.js data-security guide recommends (**Docs**):
server-only, performs authorization, returns DTOs.

### 4.2 Folder conventions inside `packages/app`

```
src/
├── app/(site)/…, app/(admin)/admin/…   routes; each mutating segment has a colocated actions.ts
├── proxy.ts                            optional; optimistic redirects only (never the only auth check)
├── instrumentation.ts                  register() and onRequestError
└── server/                             everything here starts with `import "server-only"`
    ├── container.ts                    composition root (Fixed)
    ├── env.ts                          validated app environment
    ├── auth/                           authentication setup, actor resolution
    ├── actions/define-action.ts        the action wrapper
    ├── cache-tags.ts                   the only place cache tag strings are built
    └── services/<name>-service.ts      one service per aggregate or use-case group
```

### 4.3 Request lifecycle

1. A Server Component or action calls `createRequestScope()` (**Fixed**).
2. The scope registers a fresh `em` fork (**Fixed**) and the current **`actor`**, resolved once from the session.
3. Services receive `{ em, actor, logger }` through the cradle. They never read the session themselves.
4. The service authorizes, does its work, and returns a DTO.

The `actor` carries the user's id plus whatever is needed to scope and authorize a request (role, client, project,
vendor membership). **Its fields are Open (O1, O3)** — they follow from the tenancy model and the role list.

Consequences:

- Authorization cannot be skipped by calling a service from a new entry point, because the service performs it.
- Services can be tested without Next.js by building a scope with a test `em` and a fake `actor`.
- Reading the session uses `cookies()`, so under `cacheComponents` a component that creates a request scope must be inside `<Suspense>` (**Docs**).

## 5. Design patterns — Proposal (P14)

### 5.1 Application service per use case

- One public method per use case, named with a verb.
- Order inside a use case: **authorize → load → check domain rules → mutate → flush**.
- Each mutating method runs in one `em.transactional()` call.
- Read methods return DTOs. A list that can grow without bound is paginated.

### 5.2 DTOs and mappers

- Services return plain serializable objects, never entities (**Fixed**).
- Mapping is explicit, in a `toXxxDto(entity)` function next to the service. No `toPOJO()`, no spreading entities.
- A field the caller may not see is omitted in the mapper, not hidden in the UI (**Docs**: data-security guide).

### 5.3 Validation at the boundary

- Every external input (form data, route params, search params, env) is parsed with a schema before use.
- Input schemas live in `@csa/core` and are the single definition; types are inferred from them.
- Database constraints remain the final guard; validation does not replace them.

### 5.4 Server actions: thin, wrapped, result-returning

All actions are created with one wrapper. The names below are illustrative only.

```ts
"use server";

export const doSomething = defineAction({
  schema: doSomethingSchema,                   // from @csa/core
  handler: async (input, { cradle }) => {
    await cradle.someService.doSomething(input);
    updateTag(cacheTags.something(input.id));
  },
});
```

The wrapper: creates the request scope → rejects a missing actor → parses input → calls the handler → converts a
thrown `DomainError` into a failed result → lets every other error propagate to `error.tsx`.

```ts
type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string; fieldErrors?: Record<string, string[]> };
```

Rules from the Next.js docs (**Docs**):

- An action is a public HTTP endpoint. Authentication and authorization happen on every call; a check on the page does not protect it.
- Expected errors are returned as values, not thrown to the client.
- Call revalidation before `redirect()` (it throws).
- Do not run actions in parallel from the client; they are dispatched one at a time.

### 5.5 Error model

| Kind | Representation | Shown to the user |
| --- | --- | --- |
| Expected (validation, not found, forbidden, conflict) | Subclass of the existing `DomainError`, with a stable `code` | Yes: the message is safe by definition |
| Unexpected (bug, database down) | Any other thrown value | No: generic message plus `digest`; details go to the log |

- Services throw; translation to UI happens once, in the wrapper or the page.
- Route segments with data have `error.tsx` and, where relevant, `not-found.tsx`; the app has one `global-error.tsx` (**Docs**).
- Never catch an error only to log and continue.

### 5.6 Authentication and authorization

**Fixed:** local accounts for every user; no SSO, Entra ID / Active Directory, OIDC or SAML at this stage. Do not add
identity-provider integrations or design data around an external directory.

**Open (future auth spec, O3–O4):** the list of roles; how accounts are created; how passwords are reset; the sign-in
identifier; password policy; account lifecycle; which events are audited.

**Proposal — placement of checks only:**

- Authorization rules live in one module of `@csa/core` as pure functions of `(actor, resource)`, so they can be tested without a database. Whether they are hand-written or built on a library is Open (O3).
- Scope is part of authorization: a service never returns or changes data outside the actor's scope (client / project / vendor, per O1).
- The rest of the application depends only on `actor`, never on how the user authenticated.

| Place | Check | Status |
| --- | --- | --- |
| Service method | The real one, always | Proposal |
| Page / Server Component | Redirect when there is no actor; `notFound()` when the resource is not visible to the actor | Proposal |
| `proxy.ts` | Optional cookie-presence redirect. No database access. Never the only check | Docs |
| Layout | None. Layouts do not re-render on navigation and do not protect child segments | Docs |

Session cookies are `httpOnly`, `secure`, `sameSite: "lax"`, with a minimal payload (**Docs**).

### 5.7 Workflow

**Open (discovery, O2):** the states, the transitions, who may perform each, how the stage changes the required
environments and the strictness, whether approvals are per element, per solution, per project or multi-step, and
whether a decision history or audit trail is required.

**Proposal — placement only:**

- The rules that say which change is allowed live in one module of `@csa/core`, as data or pure functions. Services ask that module; they do not encode transitions themselves.
- The same applies to stage-dependent rules.
- The mechanism (plain table or a state-machine library) is chosen once the shape is known.

### 5.8 Caching and rendering — Docs, except where marked

- Default is dynamic: a component that reads the database calls `await connection()` and sits inside `<Suspense>` (**Fixed**).
- `'use cache'` is used with an explicit `cacheLife()` and `cacheTag()`.
- Plain `'use cache'` must not hold data that depends on the actor or on a client / project scope, unless the scope is an explicit argument (and so part of the cache key). Cache keys and tags are stored in plain text: no emails or secrets in them.
- After a mutation: `updateTag(tag)` when the user must see their own change at once; `revalidateTag(tag, "max")` for background refresh. The one-argument `revalidateTag` is deprecated.
- `params`, `searchParams`, `cookies()` and `headers()` are async; pages are typed with the generated `PageProps<"/route">` helpers.
- **Proposal:** tag strings are built only in `server/cache-tags.ts`; a build error "Uncached data was accessed outside of `<Suspense>`" is fixed at the boundary, not with `export const instant = false`.

### 5.9 Dependency injection

- Registration in `container.ts`, PROXY mode, lifetimes (**Fixed**).
- **Proposal:** infrastructure a service needs (`logger`, a clock, later adapters for external systems) is also registered and received through the cradle; no service constructs another service or imports a stateful singleton module.

## 6. Coding standards — Proposal (P15)

Rows marked "existing" are already in `AGENTS.md` or follow the current code.

### 6.1 TypeScript

- `strict` and `noUncheckedIndexedAccess` stay on (existing). Add `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax: true`.
- No `any`, no non-null assertion (`!`), no `as` casts except at a validated boundary with a comment.
- No TypeScript `enum`: `const` object + union type (existing).
- Switches over a union end with an exhaustiveness check.
- Exported functions declare their return type.
- Named exports; default exports only where Next.js requires them.
- No barrel files except each package's public `index.ts`.
- Every promise is awaited, returned, or explicitly discarded with `void`.

### 6.2 Naming and files

| Thing | Convention | Basis |
| --- | --- | --- |
| Files | kebab-case (`solution-service.ts`) | Current code |
| Entity files | PascalCase, one entity per file | Existing |
| React components | PascalCase export, kebab-case file | Current code |
| Types, classes | PascalCase | Current code |
| Functions, variables | camelCase; booleans start with `is` / `has` / `can` | Proposal |
| Zod schemas | camelCase + `Schema` | Proposal |
| Database tables / columns | snake_case (MikroORM default) | Current code |

Comments explain why, not what.

### 6.3 React and Next.js

- Server Components by default; `"use client"` on the smallest leaf that needs it.
- Client components never read data themselves and never import from `server/`; they receive DTOs and call actions.
- View state that should survive reload (filters, sort, page) lives in the URL.
- Every `<Suspense>` has a fallback shaped like the final layout.
- Enable `typedRoutes: true` so broken links fail type-checking.
- No `useEffect` for data loading or for deriving state from props.
- Read the relevant bundled guide before using a Next.js API (existing).

### 6.4 Styling and UI

- Public pages: plain Tailwind. Admin pages: shadcn/ui from `@csa/ui`. Do not mix (existing).
- Theme tokens instead of hard-coded colours; variants with `cva`; class merging with `cn()` (current code).
- `@csa/ui` components are presentational only (existing).
- Accessibility: semantic elements, labelled controls, visible focus, keyboard-operable flows; status is not conveyed by colour alone. A formal target (for example WCAG 2.2 AA) is P16.
- UI language: English only, no i18n library, is P17.

### 6.5 Database and MikroORM

- `defineEntity` + `setClass`, UUID keys, indexed foreign keys, native enums, migrations only (existing).
- Integrity lives in the database: NOT NULL, unique constraints, foreign keys with an explicit delete rule.
- Always state `populate` explicitly; no lazy loading in a loop.
- One `flush` per use case, inside `em.transactional()`.
- Every generated migration is reviewed by reading its SQL (existing: "review the generated file").
- Raw SQL only with bound parameters.
- Whether migrations must stay backward-compatible with the previous app version depends on how deployments happen (P18).

### 6.6 Security

- Authorization and scope checks in services (5.6); validation at every boundary (5.3).
- Secrets come only from environment variables (existing), validated at startup and read only in `server/env.ts` and `packages/db/src/config.ts`.
- Never log secrets, session tokens or full request bodies.
- Standard security headers set in `next.config.ts` `headers()`. A strict Content-Security-Policy is a later, separate decision: the nonce approach forces every page to render dynamically (**Docs**).
- Only fictional names and `.example` domains in seeds, tests and docs (existing).

### 6.7 Logging

- One `logger` in the container; each request scope gets a child logger with a request id.
- Expected `DomainError`s are not logged at `error` level.
- `instrumentation.ts` implements `onRequestError` and logs the error with its `digest` (**Docs**).
- No `console.*` in application code.

## 7. Testing and tooling

### 7.1 General testing principles — Proposal (P19)

These are tool-independent and are meant not to constrain the CI setup task.

- Pure rules in `@csa/core` (authorization, workflow, schemas) are tested for the allowed and the denied case.
- Each service use case is tested for success, for an actor who is not allowed, and for its main domain failure.
- A bug fix starts with a test that reproduces the bug.
- Tests replace only true externals (mail, external systems, the clock) with fakes; they do not mock the module under test.
- Tests are deterministic: time and randomness that affect outcomes are injected.
- Test data is fictional (existing).

### 7.2 Left to the CI setup task — CI task

Not decided here: unit / integration / component / end-to-end test tools, how tests get a database, coverage policy,
the CI system and pipeline, required checks and branch protection, dependency and secret scanning.

Research input for that task (facts, not choices):

| Finding | Source |
| --- | --- |
| Vitest and Jest cannot render async Server Components; the Next.js docs recommend end-to-end tests for those | Bundled Next.js testing guide |
| Vitest 5.1.2 runs on Node `^22.12`, `^24` or `>=26`; workspace projects are configured with root `test.projects` | npm, Vitest docs |
| MikroORM's own guide tests with Vitest and an in-memory SQLite database; with native PostgreSQL enums in this schema a real PostgreSQL (`@testcontainers/postgresql` 12.2.2) or `@mikro-orm/pglite` 7.2.13 (PGlite is 0.x) would be needed | MikroORM docs, npm |
| `@testing-library/react` 16.3 supports React 19; Playwright is at 1.65.2 | npm |
| The Next.js docs suggest running end-to-end tests against a production build | Bundled Playwright guide |

### 7.3 Local tooling — Proposal

- `npm run format` / `format:check` (Prettier), in addition to the existing `lint` and `typecheck` (P11).
- Lint rules (P10): `no-floating-promises`, `no-misused-promises`, `consistent-type-imports`, `switch-exhaustiveness-check`, `no-explicit-any`, `no-non-null-assertion`, `no-console`; package boundaries; no `@csa/db` or `server/` imports from client components or `packages/ui`.
- Git hooks (P12): format and lint staged files before commit.
- A new runtime dependency is named in the spec that needs it, with what was considered instead (extends the existing rule in `AGENTS.md`).

### 7.4 Deployment — Proposal (P18)

Nothing about hosting is stated in `README.md` or `AGENTS.md`. If the target is a self-hosted container:

- Docker image built with `output: "standalone"` and `outputFileTracingRoot` at the monorepo root (**Docs** for monorepos).
- Migrations run as a separate step, not on application boot.
- More than one instance requires `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (**Docs**).

## 8. Caveats found during research

| Caveat | Consequence |
| --- | --- |
| No stable MikroORM 7 adapter exists for Better Auth (community adapter: prerelease only) or Auth.js (`@auth/mikro-orm-adapter` supports MikroORM 5–6) | P7 |
| TypeScript 7 is `latest` on npm but unsupported by typescript-eslint and eslint-config-next | P2 |
| `eslint-plugin-jsx-a11y` (pulled in by `eslint-config-next`) declares ESLint up to 9 only; it currently works under ESLint 10 | Watch on upgrades |
| `forbidden()` / `unauthorized()` are experimental and return 403 / 401 only before streaming starts | Not proposed |
| `React.cache` does not deduplicate inside Server Actions or Route Handlers | Resolve the actor once per request scope (4.3) |
| Better Auth's rate limiter keeps counters in memory by default and is off in development unless enabled | Relevant to the auth spec |
| Not verified: the Better Auth option that disables public sign-up; whether its password-reset endpoint reveals if an account exists; account lockout (none found in its docs) | Verify in the auth spec |

## 9. Open product questions — Open

Decided in discovery or in the feature's own spec. This spec takes no position.

| # | Question | Affects |
| --- | --- | --- |
| O1 | Tenancy and ownership model: how clients (business units), projects, vendors and users relate; what a user may see | `actor` fields (4.3), every query, cache keys (5.8), the data model |
| O2 | Workflow shape: states, transitions, levels of approval, what each stage requires, whether history / audit is required | 5.7, the workflow mechanism (3.4), the data model |
| O3 | The list of roles and what each may do | 5.6, the authorization mechanism (3.4) |
| O4 | Local accounts: how they are created, how passwords are reset, sign-in identifier, password policy, account lifecycle | The auth spec; whether email sending is needed early |
| O5 | What "already approved" means: a per-element status only, or a reusable catalogue that new submissions are matched against | The data model, caching |

## 10. Status of work

No order of work is adopted (P20 is not adopted for now). The confirmed items were implemented on 2026-12-06
(run journal `.ai/runs/2026-12-06-engineering-standards-implementation.md`, notes in section 13).

| Group | Items | State |
| --- | --- | --- |
| Confirmed and implemented (2026-12-06) | P2 TypeScript `<6.1`; P3 Zod 4; P4 forms pattern; P5 `defineAction` + `ActionResult`; P8 validated environment modules; P9 pino; P10 type-aware lint rules + package boundaries; P14 architecture and design patterns; P15 coding standards | Written into `AGENTS.md` and the code (section 13) |
| Decided differently | P1 Node.js | Stay on 22 for now; version decided with the CI setup task |
| Waits for discovery and the auth spec | P6 Better Auth; P7 its storage | No work now |
| Done in the CI setup task (2026-12-06) | P19 testing principles (confirmed); Node.js 22 in CI (P1); everything in 7.2 | Spec `2026-12-06-ci-and-testing`, `AGENTS.md` "Testing" |
| Not adopted for now | P11 Prettier; P12 lefthook; P13 Renovate; P16 WCAG target; P17 English-only UI; P18 Docker standalone deployment; P20 order of work | No work now; may be raised again later |
| Open product questions | O1–O5 (section 9) | Discovery |

Parts of confirmed sections that depend on an item above stay unadopted with it:

- Section 4.2 `auth/` folder and everything about how the session is obtained: waits for P6 / the auth spec.
- Section 6.4 accessibility target and UI language: P16, P17.
- Section 6.5 backward-compatible migrations and section 7.4: P18.
- Section 7.3 format scripts and git hooks: P11, P12.

## 11. Decisions

An item is adopted only if the "Decision" column says **confirmed**. The column records the user's decisions of
2026-12-06 and is changed only on the user's word. Confirmed does not mean implemented (section 10).

| # | Proposal | Alternative | Decision (2026-12-06) |
| --- | --- | --- | --- |
| P1 | Node.js 26 LTS, pinned | Stay on 22 (end of life 2027-04-30) or use 24 | **changed:** stay on Node.js 22 for now; decided with the CI setup task — CI uses Node.js 22 (2026-12-06) |
| P2 | Constrain TypeScript to `<6.1` | Leave unconstrained | **confirmed** |
| P3 | Zod 4 for validation | Valibot | **confirmed** |
| P4 | Forms with `useActionState` + Zod + shadcn `Field` | react-hook-form everywhere | **confirmed** |
| P5 | `defineAction` wrapper and `ActionResult` type | next-safe-action | **confirmed** |
| P6 | Better Auth as the authentication library | Hand-rolled sessions and password handling | deferred until discovery and the auth spec |
| P7 | Better Auth storage: its built-in PostgreSQL adapter on a small dedicated pool, tables declared as MikroORM entities. Note: the adapter uses Kysely internally, which touches the "no second query builder" rule | A custom MikroORM adapter (more code to own; rule untouched) | deferred until discovery and the auth spec |
| P8 | Zod-validated environment modules; `process.env` read nowhere else | Keep reading `process.env` directly | **confirmed** |
| P9 | pino for logging | `console` | **confirmed** |
| P10 | Type-aware typescript-eslint rules and eslint-plugin-boundaries | Keep the current lint set | **confirmed** |
| P11 | Prettier + Tailwind plugin | Biome; or no formatter | not now |
| P12 | lefthook git hooks | husky + lint-staged; or no hooks | not now |
| P13 | Renovate with a 7-day release delay | Dependabot; or manual updates | not now |
| P14 | Architecture and design patterns (sections 4 and 5, Proposal parts) | Amend per section | **confirmed** |
| P15 | Coding standards (section 6) | Amend per rule | **confirmed** |
| P16 | Formal accessibility target WCAG 2.2 AA | No formal target | not now |
| P17 | English-only UI, no i18n library | Add i18n from the start | not now |
| P18 | Deployment as a Docker image with standalone output; migrations as a separate step | A managed platform | not now |
| P19 | General testing principles (7.1) | Leave entirely to the CI setup task | deferred to the CI setup task; **confirmed** in the CI setup task (2026-12-06, spec `2026-12-06-ci-and-testing`) |
| P20 | Order of work (section 10) | Different order | not now |

## 12. Acceptance

- Each item in section 11 is confirmed, changed or rejected by the user, and this spec is updated to match (done on 2026-12-06 for all items; deferred and "not now" items stay recorded here).
- Confirmed items are written into `AGENTS.md` by the task that introduces them.
- This spec moves to `implemented/` when all confirmed items are reflected in `AGENTS.md` and the code.

## 13. Implementation notes (2026-12-06)

The confirmed items are in `AGENTS.md` ("Tech stack", "Architecture and design patterns", "Coding standards") and in
the code. Where the implementation differs from or refines the text above:

| Item | What was done |
| --- | --- |
| P8, 6.6 | Database settings are validated in `packages/db/src/env.ts` (read by `config.ts`), app settings in `packages/app/src/server/env.ts` (`LOG_LEVEL`). `instrumentation.ts` imports the app env in `register()`, so an invalid value stops the server at start. `process.env` elsewhere is a lint error |
| P5 | `ActionResult` lives in `@csa/core`, so client components can type `useActionState` without importing server code. The wrapper's signature is `(previousState, FormData \| object)`. The "rejects a missing actor" step waits for the auth spec (P6), as section 10 says |
| P5, 5.5 | `DomainError` now has a stable `code`; subclasses `ValidationError`, `NotFoundError`, `ForbiddenError`, `ConflictError` |
| P10 | One root `eslint.config.mjs` for all packages (the separate `packages/app` config was removed): boundaries need repo-root-relative patterns. Client components importing `@csa/db`, `server/` or `server-only` are caught by a small local rule (`csa/no-server-imports-in-client`) |
| P4 | No form exists yet; the shadcn `field` component is added with the first form |
| 4.2, 5.8 | `server/cache-tags.ts` is created with the first cache tag (no tags exist yet) |
| 6.6 | Security headers: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`; `poweredByHeader: false`. HSTS is left to the deployment decision (P18) |
| 5.1 | `SolutionService.listSolutions()` (provisional vertical slice) is not paginated yet; to be addressed when the real model replaces it |
