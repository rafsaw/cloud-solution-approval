# CI pipeline, unit and integration testing

Goals:
- GitHub Actions CI for every pull request on Node.js 22: lint + typecheck, build, unit tests, integration tests.
- Unit tests with Vitest (+ Testing Library / jsdom) and a 100 % coverage gate; unit tests for all existing code.
- Integration tests: ephemeral PostgreSQL via Testcontainers, production build, browser driven by agent-browser.
- `AGENTS.md` makes 100 % unit coverage binding for every new feature; P19 testing principles become binding.

Spec: [.ai/specs/2026-12-06-ci-and-testing.md](../specs/2026-12-06-ci-and-testing.md)
Status: in-progress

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
