# CI pipeline and testing frameworks

Date: 2026-12-06
Status: implemented (2026-12-06, PR #3) — confirmed by the user on 2026-12-06 (dependencies, plan, coverage scope "all of src except migrations"); P19 confirmed with it
Related: `.ai/specs/implemented/2026-12-06-engineering-standards.md` (sections 7.1, 7.2 — "CI task")

## 1. Goal

Every pull request runs, on GitHub Actions with Node.js 22:

1. **Build** — `npm run build` succeeds.
2. **Lint** — `npm run lint` and `npm run typecheck` pass.
3. **Unit tests** — Vitest, with a **100 % coverage gate** (statements, branches, functions, lines).
4. **Integration tests** — the production build runs against an ephemeral PostgreSQL started by
   Testcontainers; tests drive a real browser with `agent-browser`.

`AGENTS.md` makes 100 % unit coverage binding for every new feature. All existing code gets unit tests.

## 2. New dev dependencies (root `package.json`, versions on 2026-12-06)

| Package | Version | Why | Considered instead |
| --- | --- | --- | --- |
| `vitest` | 5.1.2 | Unit + integration runner; ESM/TS-native, `test.projects` for the workspaces; documented by the bundled Next.js guide | Jest (needs a TS/ESM transform setup; Next guide covers both) |
| `@vitest/coverage-v8` | 5.1.2 | Coverage + thresholds | `@vitest/coverage-istanbul` (slower, instruments code) |
| `jsdom` | 31.0.1 | DOM for client-component tests | `happy-dom` (less complete DOM) |
| `@testing-library/react` + `@testing-library/dom` | 16.3.3 / 10.4.2 | Render and query components by role/text | `react-dom/test-utils` (removed in React 19) |
| `testcontainers` + `@testcontainers/postgresql` | 12.2.2 | Ephemeral PostgreSQL per test run (native enums rule out SQLite) | `@mikro-orm/pglite` (PGlite 0.x, not real PostgreSQL); docker-compose service in CI (not ephemeral per run, not usable the same way locally) |
| `agent-browser` | 0.45.0 | Browser driver for integration tests (requested); downloads Chrome for Testing | Playwright (not requested) |

Not added: `@vitejs/plugin-react` (Vite transforms TSX with the automatic runtime itself),
`vite-tsconfig-paths` (one explicit `@/` alias), `@testing-library/user-event` (`fireEvent` suffices now).
Node requirements are met by Node 22.22+: jsdom 31 `^22.22.2`, testcontainers `>=22.22`, Vitest `^22.12`.

## 3. Test layout

| Kind | Where | Environment | Runs in |
| --- | --- | --- | --- |
| Unit (`*.test.ts`) | colocated next to the source in `packages/*/src/` | node | `npm run test` / `test:coverage` |
| Unit, components (`*.test.tsx`) | colocated | jsdom | same |
| Integration | `packages/app/tests/integration/*.test.ts` | node + Docker + Chrome | `npm run test:integration` |

- One root `vitest.config.mts` with `test.projects`: `unit` (node), `unit-dom` (jsdom), `integration`.
- `server-only` is aliased to an empty module in tests (it throws outside the `react-server` condition).
- Unit tests replace only true externals: the database (a fake `em` / an ORM created without a connection),
  the DI container for pages and actions, `next/font`. Async Server Components are rendered with
  `react-dom/static` `prerenderToNodeStream` (RTL cannot render them).
- **Coverage gate (unit projects only):** 100 % on all four metrics for `packages/*/src/**/*.{ts,tsx}`.
  Excluded: generated migrations (`packages/db/src/migrations/**`; run by the integration setup), test files,
  type-only files are reported as fully covered by v8 anyway. Any further exclusion needs a comment with the
  reason and agreement in review.

### Integration run (global setup)

1. Start `postgres:17-alpine` (same image as `docker-compose.yml`) with `@testcontainers/postgresql`.
2. Apply migrations and run `DatabaseSeeder` through the MikroORM CLI (`npm run db:migrate` / `db:seed`
   with the container's `DATABASE_URL`) — the same path as a real deployment.
3. Start `next start` on a free port from an existing production build (`npm run build` first — the Next.js
   docs recommend testing a production build); wait until it answers.
4. Tests call the `agent-browser` CLI (own `--session` per run): open pages, read text/snapshots, click links,
   check URLs. HTTP-level checks (security headers) use `fetch`. A DB-level test checks
   `SolutionService.listSolutions` ordering and seeder idempotency against the real database.
5. Teardown: close the browser session, stop the server, stop the container.

## 4. CI workflow (`.github/workflows/ci.yml`)

Triggers: `pull_request` (and `push` to `main`, so `main` has a status too). Node 22 via `actions/setup-node`
with npm cache; `npm ci`. Parallel jobs (each is a separate check):

| Job | Steps |
| --- | --- |
| `lint` | `npm run lint`, `npm run typecheck` |
| `unit` | `npm run test:coverage` (fails below 100 %) |
| `build` | `npm run build` (with the `.next/cache` cache from the Next.js CI guide) |
| `integration` | `npm run build`, `npx agent-browser install --with-deps`, `npm run test:integration` |

The integration job builds on its own: Turbopack's `.next/node_modules` symlinks do not survive
`upload-artifact`. `concurrency` cancels superseded runs of the same PR. Branch protection (required checks)
is a repository setting, done by the owner on GitHub — not part of this change.

## 5. `AGENTS.md` changes

- Tech stack rows: unit tests (Vitest + RTL), integration tests (Testcontainers + agent-browser), CI (GitHub Actions, Node 22).
- New section **Testing** (binding): every new or changed source file ships with unit tests; 100 % coverage is
  enforced and must not be lowered or bypassed with ignore comments/exclusions without agreement; where tests
  live; what to fake; a user-visible flow gets an integration test; a bug fix starts with a failing test;
  the principles from engineering-standards 7.1 become binding.
- Commands table and pre-commit checklist: `npm run test:coverage` (and `test:integration` when relevant).

## 6. Out of scope

Branch protection, dependency/secret scanning, Node 24/26 upgrade, deployment, Prettier/git hooks.

## 7. Implementation notes (2026-12-06)

| Item | What was done |
| --- | --- |
| Test helpers | Root `test/`: `server-only` stub, Testing Library cleanup, fixtures, `renderServerComponent` (`react-dom/static` `prerender`). A root `tsconfig.json` covers `test/` and `vitest.config.mts`; `npm run lint` lints them too |
| `@/` alias | One `resolve.alias` entry in `vitest.config.mts`; no `vite-tsconfig-paths` |
| MikroORM CLI | The CLI loads every file in `seeders/` and `migrations/`, including colocated tests; `glob: "!(*.d\|*.test).{js,ts}"` (migrations: `…{js,ts,cjs}`) in `mikro-orm.config.ts` |
| Unit tests without a database | `initOrm()` connects lazily: entities are created in memory, `onCreate` hooks run via `computeChangeSets()`, the `em` query method is spied on |
| Integration harness | `global-setup.ts` is the only test file allowed to read `process.env` (lint exception, `AGENTS.md`); empty `<table hidden>` placeholders from React streaming → selectors scoped to `main` |
| CI | Chrome sandbox kept on Ubuntu 24.04 by lifting `kernel.apparmor_restrict_unprivileged_userns`; coverage report uploaded as an artifact |
| Visual evidence (added before merge, user request) | `Browser.screenshot()` saves a full-page PNG of every visited page (public site, admin panel, public site after navigating back) to `test-results/screenshots/`; the integration job uploads it as the `integration-screenshots` artifact on every run (`!cancelled()`, `if-no-files-found: error`) next to `coverage` |
| Branch protection (done 2026-12-06 on the user's request, though section 6 had it out of scope) | `main`: pull request required (0 approvals), the four jobs as required checks pinned to GitHub Actions (`app_id` 15368), `strict` (up to date with `main`), enforced for admins, no force pushes / deletion. Set with `gh api -X PUT repos/<owner>/<repo>/branches/main/protection` |
| `npm audit` | 7 moderate findings in testcontainers' transitive `glob`/`minimatch` (dev only). The suggested fix downgrades testcontainers to 10.x, so it was not applied |
