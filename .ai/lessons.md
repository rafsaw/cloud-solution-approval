# Lessons Learned

Long-term memory for AI agents (and humans) working on this project. Read this index **before starting a task**; add to it **after fixing a bug, finding a pitfall, or learning something worth keeping**.

## How it works

- This file is the **index**: one line per lesson, newest at the bottom.
- Details live in `.ai/lessons/YYYY-MM-DD-slug.md` (one file per lesson).
- Small, self-explanatory lessons may live only as an index line (no detail file).
- Do not rewrite or delete old lessons. If a lesson turns out to be wrong, add a new one that supersedes it and mark the old line with `(superseded by <slug>)`.
- Write lessons that are specific and actionable: what happened, why, and what to do differently.

### Index line format

```
- [YYYY-MM-DD] <category> — <one-sentence lesson> → [details](lessons/YYYY-MM-DD-slug.md)
```

Categories: `bug`, `pitfall`, `convention`, `tooling`, `architecture`, `process`.

### Detail file template (`.ai/lessons/YYYY-MM-DD-slug.md`)

```markdown
# <Title>

Date: YYYY-MM-DD
Category: bug | pitfall | convention | tooling | architecture | process
Related: <run journal, spec, commit or PR — optional>

## Context
What was being done, what went wrong or was discovered.

## Lesson
The finding, stated so it can be applied without the context.

## What to do next time
Concrete guidance.
```

## Lessons

<!-- Append new lessons below this line. -->
- [2026-12-06] tooling — shadcn CLI in `packages/ui` rewrote the `cn` import to the unrelated npm package `cn` and installed it; always check imports and `package.json` after `shadcn add` → [details](lessons/2026-12-06-shadcn-monorepo-utils-alias.md)
- [2026-12-06] pitfall — with the Next.js app in `packages/app`, `next dev` writes its managed agent-rules block to `packages/app/AGENTS.md` (not the root one); commit it, the root `AGENTS.md` only points to it.
- [2026-12-06] tooling — `LayoutProps`/`PageProps` globals exist only after route types are generated: type-check the app with `next typegen && tsc --noEmit` (the `typecheck` script does this).
- [2026-12-06] tooling — extra args to root `db:*` scripts are swallowed by the nested `npm run -w` call; pass flags directly, e.g. `npm run migration:create -w @csa/db -- --blank`.
- [2026-12-06] tooling — TypeScript 7 is `latest` on npm, but typescript-eslint 8.74 and eslint-config-next 16.5 require `<6.1.0`; never run a bare `npm i typescript@latest`, check both peer ranges first.
- [2026-12-06] architecture — no stable MikroORM 7 adapter exists for Better Auth or Auth.js (`@auth/mikro-orm-adapter` supports MikroORM 5–6 only); auth storage needs an explicit decision (see spec `2026-12-06-engineering-standards`, P7).
- [2026-12-06] process — user correction: authentication is local accounts for all users (no external identity provider); the draft spec had assumed company SSO / Entra ID for reviewers without being told. Do not assume an external identity provider or other organisational context the repo does not state — ask or mark it as an open decision; the constraint is now in `README.md` ("Authentication scope").
- [2026-12-06] process — user correction: a tech-standards spec must not decide product design (tenancy, roles, workflow shape, account management) or pre-empt separately planned tasks (testing tools, CI), and recommendations must not be worded as defaults that apply "unless changed"; label every item as fixed / from docs / proposal / open and adopt nothing without explicit confirmation. Product facts live in `README.md` ("Product scope").
- [2026-12-06] tooling — lint the npm-workspaces monorepo with one root `eslint.config.mjs`; boundaries `root-path` and Next `rootDir` must be absolute, and the TypeScript import resolver must be referenced by path (nested in `eslint-config-next`) → [details](lessons/2026-12-06-eslint-monorepo-root-config.md)
- [2026-12-06] pitfall — under `cacheComponents`/PPR, the `error.tsx` text for an error inside a streamed Suspense boundary did not appear in the curl-fetched HTML; verify server errors via the `onRequestError` log line and its `digest`, and the error UI in a browser.
- [2026-12-06] bug — `mikro-orm seeder:run` (and `migration:*`) load every file in their folder, so a colocated `DatabaseSeeder.test.ts` was imported by the CLI and crashed it ("Vitest failed to find the runner"); `mikro-orm.config.ts` now sets `glob: "!(*.d|*.test).{js,ts}"` for seeders and migrations — keep it when touching that config.
- [2026-12-06] tooling — async Server Components can be unit-tested: `prerender` from `react-dom/static` waits for every `<Suspense>` boundary (Testing Library's `render` and `renderToString` cannot); use `test/render-server-component.ts`.
- [2026-12-06] tooling — `vi.mock("@csa/db", …)` also replaces the module's static imports in the test file itself; get the real implementation with `vi.importActual`. An ORM from `initOrm()` connects lazily, so unit tests can create entities and run `onCreate` hooks (`em.getUnitOfWork().computeChangeSets()`) without a database.
- [2026-12-06] pitfall — React streaming leaves empty `<table hidden>` placeholders directly under `<body>` on pages with streamed table content; scope browser selectors in integration tests to `main` (e.g. `main table`), or counts double.
- [2026-12-06] tooling — required status checks in branch protection are matched by the CI job `name:` (e.g. "Unit tests (100% coverage)"), not the job id; renaming a job without updating branch protection leaves every PR blocked on a check that never reports. Pin required checks to GitHub Actions (`app_id` 15368) so another app cannot satisfy them.
- [2026-12-06] process — the `om-*` pipeline skills write run plans into `paths.runs` (`.ai/runs`): `om-auto-create-pr` as `YYYY-MM-DD-slug.md`, `om-auto-create-pr-loop` as a `YYYY-MM-DD-slug/PLAN.md` folder; that plan is the task journal (no second file), and `test:integration` is deliberately not in `validation.commands` (needs Docker; CI-required) — run it locally when pages, flows or the DB change.
- [2026-12-06] pitfall — `gh label list` (and `gh issue/pr list`) cap at 30 results without warning; check labels only via the tracker guards (`label_exists` paginates) → [details](lessons/2026-12-06-gh-label-list-default-limit.md)
- [2026-12-06] tooling — `mikro-orm migration:check` reports entity/schema drift (a new migration is needed), not pending migrations; to detect unapplied migrations use `migration:pending` (`npm run -s migration:pending -w @csa/db`, prints `No pending migrations`).
- [2026-12-06] pitfall — on Windows `npm` is `npm.cmd` and only starts through a shell; passing an args array together with `shell: true` triggers Node's DEP0190 warning, so spawn npm there as one command string built from fixed arguments only (`scripts/setup/system.ts`).
- [2026-12-06] tooling — ESLint fails when a path argument does not exist (e.g. `eslint scripts` before `scripts/` has a file); add a folder to the root `lint` script in the same commit as its first file.
