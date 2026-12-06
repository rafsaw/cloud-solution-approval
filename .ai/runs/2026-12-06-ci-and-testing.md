# CI pipeline, unit and integration testing

Goals:
- GitHub Actions CI for every pull request on Node.js 22: lint + typecheck, build, unit tests, integration tests.
- Unit tests with Vitest (+ Testing Library / jsdom) and a 100 % coverage gate; unit tests for all existing code.
- Integration tests: ephemeral PostgreSQL via Testcontainers, production build, browser driven by agent-browser.
- `AGENTS.md` makes 100 % unit coverage binding for every new feature; P19 testing principles become binding.

Spec: [.ai/specs/implemented/2026-12-06-ci-and-testing.md](../specs/implemented/2026-12-06-ci-and-testing.md)
Status: done

---

## Log

### 2026-12-06 — CI and testing spec
- Covers: spec `2026-12-06-ci-and-testing` (tools, versions, alternatives, test layout, coverage gate, CI jobs, `AGENTS.md` changes).
- Decisions/pitfalls: user confirmed the dependencies and plan, coverage scope "all of `packages/*/src` except generated migrations", and P19 as part of this task. Verified on npm: all tools support Node 22.22+ (jsdom 31 `^22.22.2`, testcontainers `>=22.22`).
- Remaining: test tooling + unit tests, integration harness, CI workflow, `AGENTS.md`.

### 2026-12-06 — Vitest setup and unit tests for all existing code
- Covers: dev dependencies from the spec; root `vitest.config.mts` (projects `unit`, `unit-dom`, `integration`; v8 coverage, 100 % thresholds, migrations excluded); `test/` helpers (server-only stub, DOM cleanup, fixtures, `renderServerComponent`); root `tsconfig.json` and lint for those files; scripts `test`, `test:coverage`, `test:integration`; 26 unit test files, 100 % statements/branches/functions/lines. Verified that an untested file fails the gate.
- Bug fixed: the MikroORM CLI loaded `seeders/DatabaseSeeder.test.ts` as a seeder — `glob` in `mikro-orm.config.ts` now skips `*.test` (verified with `db:seed` and `migration:list`).
- Decisions/pitfalls: async Server Components rendered with `react-dom/static` `prerender`; DB replaced by a lazily connecting ORM + spied `em`; lessons recorded. `npm audit` reports 7 moderate issues in testcontainers' transitive `glob`/`minimatch` (dev only; the suggested fix downgrades testcontainers to 10.x).
- Remaining: integration harness and tests, CI workflow, `AGENTS.md`.

### 2026-12-06 — Integration tests: Testcontainers + production build + agent-browser
- Covers: `packages/app/tests/integration/` — global setup (postgres:17-alpine via `@testcontainers/postgresql`, `db:migrate` + `db:seed` through the MikroORM CLI, `next start` on a free port, teardown), `Browser` wrapper over the agent-browser CLI (own `--session` per instance), tests for the public page, navigation to/from the admin panel, security headers, 404, `SolutionService` ordering on PostgreSQL, seeder idempotency, unique and cascade constraints. 9 tests, ~5 s locally after the build.
- Decisions/pitfalls: React streaming adds empty `<table hidden>` under `<body>` → selectors scoped to `main` (lesson recorded). `global-setup.ts` is the one test file allowed to read `process.env` (lint exception). Requires an existing `npm run build`; fails with a clear message otherwise.
- Remaining: CI workflow, `AGENTS.md` / README, verify CI on the PR.

### 2026-12-06 — GitHub Actions CI and binding testing rules
- Covers: `.github/workflows/ci.yml` (pull requests, pushes to `main`, manual; Node 22; jobs Lint and typecheck / Unit tests (100% coverage) / Build / Integration tests; Next.js build cache; coverage report artifact); `AGENTS.md` (stack rows, new "Testing" section with the 100 % coverage rule and P19 principles, layout, commands, checklist, MikroORM glob note, `process.env` exception); README; engineering-standards spec: P19 confirmed, Node 22 in CI.
- Decisions/pitfalls: the integration job builds itself (Turbopack `.next/node_modules` symlinks do not survive artifacts); on Ubuntu 24.04 the AppArmor userns restriction is lifted so Chrome keeps its sandbox. Action versions checked on GitHub (checkout/setup-node v7, cache v6, upload-artifact v7). Not yet run on GitHub.
- Remaining: run CI on the PR and fix what fails; then mark the spec implemented.

### 2026-12-06 — CI verified, spec implemented
- Covers: implementation notes in the spec (section 7), spec moved to `implemented/`, journal status `done`.
- Verified: on PR #3 all four jobs passed on GitHub (Build 47 s, Lint and typecheck 1 min 6 s, Unit tests 40 s: 26 files at 100 %, Integration tests 1 min 30 s: 2 files / 9 tests, Chrome sandbox on after the AppArmor sysctl).
- Remaining: owner marks the four checks as required in branch protection (a GitHub setting).

### 2026-12-06 — Screenshots of every visited page as a CI artifact
- Covers: `Browser.screenshot(name)` (full-page PNG via `agent-browser screenshot --full`, fails on a missing/empty file); screenshots `01-public-site`, `02-admin-panel`, `03-public-site-after-navigating-back`; global setup empties `test-results/screenshots/` per run; `.gitignore`; CI step "Upload page screenshots" (`integration-screenshots`, on every non-cancelled run, error if no files); `AGENTS.md` and spec notes. User request before merging PR #3.
- Decisions/pitfalls: the first screenshot waits for the streamed text so it never captures the Suspense fallback. Verified locally: 9 tests pass, 3 PNGs (1280×577, 1280×1288, 1280×577) checked visually.
- Remaining: CI on PR #3 must pass with the new artifact.

### 2026-12-06 — Branch protection on main
- Covers: on the user's request, branch protection on `main` via the GitHub API (repository setting, not code): PR required with 0 approvals, the four CI jobs as required checks pinned to GitHub Actions, `strict`, enforced for admins, no force pushes or deletion. Documented in `AGENTS.md` ("CI"), the `ci.yml` header and the spec notes; lesson about job names = required check names.
- Decisions/pitfalls: 0 approvals because the owner works alone (a PR author cannot approve their own PR); `enforce_admins` on, so the owner also merges only green PRs — it can be switched off in Settings → Branches in an emergency.
- Remaining: PR #3 was merged before this entry; this lands through its own PR (the first one under the new protection), which must pass all four checks.
