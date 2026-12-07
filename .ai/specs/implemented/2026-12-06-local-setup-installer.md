# One-command idempotent local setup (`npm run setup`)

Issue: #6

## 📝 TLDR

A developer who clones the repository today runs five commands from README → *Getting Started* by hand before `npm run dev` works. This spec proposes a root `npm run setup` that runs those steps in order, checks prerequisites first, and on every later run detects what is already done and skips it, so it is always safe to re-run. The manual steps stay in the README as the alternative.

## Resolved assumptions (autonomous defaults)

| # | Question | Chosen answer | Rationale |
| --- | --- | --- | --- |
| A1 | Should `npm run setup` start `npm run dev` at the end? | **No.** It ends with a summary and prints the next command (`npm run dev`) and the two URLs. No `--dev` flag for now. | A command that never exits would hide the summary and the exit code. A flag can be added later without breaking anything. |
| A2 | Where does the installer live, and in which language? | **TypeScript in root `scripts/setup/`**, run by Node's built-in type stripping. A tiny plain-JS entry `scripts/setup.mjs` checks the Node version first. `scripts/` is **added** to root lint, typecheck and the 100 % coverage gate. | Keeps the project's strict TypeScript and coverage rules (AGENTS.md "Testing") without a new dependency, and works before `npm install` because it uses only Node built-ins. Adding files to coverage is an inclusion, not an exclusion. |
| A3 | Minimum Node version? | **Node.js 22.18+** (type stripping on by default). README "Requirements" changes from "Node.js 22+" to "Node.js 22.18+". | Earlier 22.x releases need a flag for `.ts` files. CI uses the latest Node 22 (`actions/setup-node` with `22`), so CI is unaffected. |
| A4 | How does the installer know whether seed data exists? | Read the vendor count with `psql` inside the Compose `postgres` container. If the query fails for any reason, run the seeder anyway. | `DatabaseSeeder` is already idempotent (`packages/db/src/seeders/DatabaseSeeder.ts:12`), so falling back to running it is always safe. The check only makes it possible to report the step as skipped. |
| A5 | Should `setup` also reset the database, run `npx agent-browser install` or build? | **No.** These are out of scope. | Smallest scope that solves the issue. `db:down`, the browser install and `build` stay separate commands. |

None of these needs human confirmation before merge. Each one only affects local developer tooling and can be reversed without touching data or contracts.

## 📝 Problem Statement

README → *Getting Started* (`README.md`, section "Getting Started") lists `npm install`, `cp .env.example .env`, `npm run db:up`, `npm run db:migrate` and `npm run db:seed`. Each new contributor and each fresh clone or worktree repeats them. Steps can be missed, and running `cp .env.example .env` again silently overwrites local `.env` edits. Issue #6 asks for one command that is safe to run any number of times.

## 📝 Proposed Solution

A root script `"setup": "node scripts/setup.mjs"` in `package.json`. It runs the steps below in order and prints one line per step with the status `done`, `skipped` or `failed`. The first failure stops the run with exit code 1 and a hint on what to fix. Because every step is skipped when its result already exists, fixing the cause and running `npm run setup` again resumes from where it stopped.

| # | Step | Skipped when | Otherwise runs |
| --- | --- | --- | --- |
| 0 | Prerequisites | — (always checked; never changes anything) | Node ≥ 22.18 (checked in `scripts/setup.mjs` before any TypeScript loads), `docker info` succeeds (CLI present and daemon running), `docker compose version` succeeds |
| 1 | Dependencies | `node_modules/.package-lock.json` exists and is not older than `package-lock.json` | `npm install` |
| 2 | Environment file | `.env` exists. It is **never** overwritten. | copy `.env.example` → `.env` |
| 3 | Database container | `docker compose ps postgres` reports the service running and `healthy` | `docker compose up -d --wait postgres` (same command as `npm run db:up`) |
| 4 | Migrations | `npm run -s migration:pending -w @csa/db` reports `No pending migrations` | `npm run db:migrate` |
| 5 | Seed data | `docker compose exec -T postgres psql -U csa -d cloud_solution_approval -tAc "select count(*) from vendor"` exits 0 and prints a number > 0 (A4) | `npm run db:seed` |
| — | Summary | — | prints the next command (`npm run dev`) and `http://localhost:3000`, `http://localhost:3000/admin` |

Note for implementers: issue #6 suggests `mikro-orm migration:check`. That command reports whether the **entities** differ from the schema (a new migration is needed). It does not report **pending** migrations. Use `migration:pending`; a script for it is added to `packages/db/package.json`. If its output text ever changes, the installer runs `db:migrate`, which is a no-op when nothing is pending, so the fallback is safe.

**Alternatives considered**

- *Bash script*: rejected. It does not run on Windows without WSL, and it would be the only untested, unlinted code in the repo.
- *Always run every command, because each one is already idempotent*: rejected as the only mechanism. `cp` is not idempotent, and the issue asks for skipped steps to be visible. Steps 3–5 still fall back to their idempotent command whenever detection is uncertain.
- *A setup tool such as `zx` or `execa`*: rejected. It would be a new dependency, and it cannot run before `npm install`.

## 📝 Architecture

```
package.json            "setup": "node scripts/setup.mjs"
scripts/package.json    {"type": "module"} so Node loads the .ts files as ESM without a typeless-package warning
scripts/setup.mjs       plain JS: Node version gate, then `await import("./setup/main.ts")`
scripts/setup/steps.ts  step list + runSetup(deps): pure orchestration, all I/O injected
scripts/setup/system.ts real deps: run (spawnSync), file checks/copy (node:fs), output (process.stdout)
scripts/setup/main.ts   wires system → runSetup, sets process.exitCode
scripts/setup/*.test.ts unit tests (steps with fake deps; system with mocked node:child_process / node:fs)
```

- `steps.ts` receives a `SetupDeps` object (`run(cmd, args) → {status, stdout}`, `exists(path)`, `mtimeMs(path)`, `copyFile(from, to)`, `write(line)`) so every skip and run branch is unit-testable without Docker or a database. This follows AGENTS.md: change the design rather than skip coverage.
- Output goes through `process.stdout.write` in `system.ts`. `console.*` is forbidden by lint, and the installer reads no environment variables (`no-restricted-properties` stays satisfied). Child processes inherit the environment unchanged.
- `npm` is spawned with `shell: true` on Windows only (`npm.cmd`). Everything else uses argument arrays, with no shell string interpolation.
- Commands run from the repository root, resolved from `import.meta.url`, so `npm run setup` works from any workspace directory.
- The installer uses only Node built-ins, so it runs before `npm install` has created `node_modules`.

**Config changes (inclusions only):**

- `tsconfig.json` (root): `include` adds `scripts/**/*.ts`; `compilerOptions` add `allowImportingTsExtensions: true` (allowed because `noEmit` is set) and `erasableSyntaxOnly: true`, so TypeScript rejects syntax that Node's type stripping cannot run (enums, parameter properties, namespaces).
- `vitest.config.mts`: the `unit` project `include` adds `scripts/**/*.test.ts`; `coverage.include` adds `scripts/**/*.ts`. The 100 % thresholds are unchanged.
- Root `package.json` `lint`: `eslint test scripts vitest.config.mts`. Root `typecheck` already runs `tsc --noEmit` on the root `tsconfig.json`.
- `scripts/setup.mjs` is plain JS, like `eslint.config.mjs`. ESLint lints it without type checking, and coverage does not include it. It contains only the version comparison and the dynamic import, because it must run on Node versions that cannot load `.ts`.

No change to packages' runtime code, the database schema, DI, or pages. `packages/db/package.json` gains one script (`"migration:pending": "mikro-orm migration:pending"`).

## 📝 UI/UX

Terminal output only. Example on a second run:

```
Cloud Solution Approval — local setup
✔ prerequisites   Node 22.23.3, Docker 28.x, Compose v5.x
– dependencies    skipped (node_modules up to date)
– .env            skipped (exists, not overwritten)
– database        skipped (postgres running, healthy)
– migrations      skipped (no pending migrations)
– seed data       skipped (vendors already present)

Setup complete. Next: npm run dev → http://localhost:3000 and http://localhost:3000/admin
```

Each status is shown as a word (`done` / `skipped` / `failed`) as well as a symbol, so it does not rely on the symbol or on colour (AGENTS.md accessibility rule). The output uses no ANSI colours.

## 📝 Edge Cases & Failure Scenarios

| Situation | What the user sees |
| --- | --- |
| Node < 22.18 | `failed prerequisites — Node.js 22.18+ required, found vX`; exit 1, before anything else runs |
| Docker CLI missing / daemon stopped | `failed prerequisites — Docker is not running (docker info failed). Start Docker Desktop / the docker service and re-run npm run setup.`; exit 1 |
| `npm install` fails (network) | step `dependencies` failed, npm's own output is shown above; re-run resumes |
| Port 5432 already used by another PostgreSQL | step `database` failed; hint: stop the other server, or set `POSTGRES_PORT` and the matching port in `DATABASE_URL` in `.env` |
| `.env` exists but is edited (other port/DB) | `.env` is kept. Later steps use it as-is. Step 5 reads the count from the default database in the Compose container (`cloud_solution_approval`). If `.env` points at another server, the query fails and the seeder runs, which is idempotent. **Known limitation:** if `.env` names a *different database in the same container* and the default database already has vendors, the step reports `skipped` and the `.env` database stays unseeded; run `npm run db:seed` by hand in that case. |
| Migration fails | step `migrations` failed with MikroORM's output; seed is not attempted |
| `package-lock.json` changed after a `git pull` | lockfile newer than `node_modules/.package-lock.json`, so `npm install` runs again |
| Run from a sub-directory (`packages/app`) | npm resolves the root script; paths are resolved from the script file, so the same behaviour |
| Interrupted with Ctrl+C | the current child process stops; nothing is half-written by the installer itself (the `.env` copy is a single file copy); re-run resumes |

## 📝 Risks & Impact Review

- **Raised documented minimum Node version** (22 → 22.18): affects only contributors on older 22.x, who get a clear message. Reversible by switching the script to `node --experimental-strip-types`.
- **New root folder in the quality gates** (`scripts/`): later root scripts must meet the same lint, typecheck and 100 % coverage rules. This is intended.
- **Tight coupling to Compose service name, DB credentials and table name** in step 5 (`postgres`, `csa`, `cloud_solution_approval`, `vendor`). If any of them changes, detection fails and the seeder runs anyway (safe), but the step is reported as `done` instead of `skipped`. The values come from `docker-compose.yml`. Implementers keep them in one constant with a comment pointing to that file.
- No data is deleted and no destructive Docker command is used (`down`, `-v`, `prune` are never called).

## 📋 Phasing

Phase 1 is the whole change, a single shippable PR: installer, config inclusions, tests, README.

## 📋 Implementation Plan

### Phase 1 — `npm run setup`

1. **Step engine and quality-gate inclusions (one step).** The config changes need a real file to exist first: ESLint fails on a `scripts` folder that does not exist, and git does not track empty folders. So this step adds `scripts/package.json` (`{"type": "module"}`), `scripts/setup/steps.ts` with `runSetup(deps)` and the six steps from the table, and `steps.test.ts`. For each step the tests cover the skip branch, the run branch and the failure branch (stop + hint), plus the summary output. In the same step: root `tsconfig.json` (`include` `scripts/**/*.ts`, `allowImportingTsExtensions`, `erasableSyntaxOnly`), `vitest.config.mts` (unit include + coverage include), the root `lint` script adds `scripts`, and `packages/db/package.json` gets `"migration:pending"`. Verify: `npm run lint`, `npm run typecheck`, `npm run test:coverage` (100 %).
2. **System adapter and entry points.** `scripts/setup/system.ts` (spawnSync/fs/stdout, Windows `shell` switch), `scripts/setup/main.ts` (exit code), `scripts/setup.mjs` (Node gate + dynamic import), root `"setup"` script; `system.test.ts` with mocked `node:child_process` / `node:fs`. Verify: coverage 100 %; `npm run lint`, `npm run typecheck`.
3. **AGENTS.md.** Update the sentences that this change makes wrong: the coverage rule's scope (`packages/*/src/**` → plus `scripts/**`), "the root `tsconfig.json` covers only `vitest.config.mts` and `test/`", the *Monorepo layout* tree (add `scripts/`), and the *Commands* table (add `npm run setup`).
4. **README.** *Getting Started*: `npm run setup` as the recommended path (what it does, safe to re-run), the manual commands kept under "Manual setup (alternative)", requirements "Node.js 22.18+, Docker"; add `npm run setup` to the *Scripts* table.
5. **Manual verification (recorded in the PR).** In a fresh clone or worktree, so it gets its own Compose project and volume, with the main checkout's database stopped (`npm run db:down`, which keeps the volume): run `npm run setup` twice. The first run reports every step `done`. The second must report **every** step after prerequisites as `skipped`. This is the only check that the real `migration:pending` text and the real `psql` output match what the unit tests' fakes assume, so record both outputs in the PR. `npm run dev` then serves `/` and `/admin`. Also verify the Docker-stopped message. No integration test is added: the installer is not a user flow of the built app, and its logic is covered by unit tests.
