# One-command idempotent local setup (`npm run setup`) — issue #6

Goals:
- Add `npm run setup`: runs README → Getting Started steps in order, skips steps already done, safe to re-run.
- Update README (setup as recommended path, manual steps as alternative) and AGENTS.md.

Spec: [.ai/specs/implemented/2026-12-06-local-setup-installer.md](../specs/implemented/2026-12-06-local-setup-installer.md)
Status: done

## Execution plan (implementation PR)

Source doc: .ai/specs/implemented/2026-12-06-local-setup-installer.md
Engine: om-auto-create-pr (steps: 5, --loop: no)

Goal: ship `npm run setup` exactly as the spec's Implementation Plan describes.
Scope: `scripts/` (new), root `package.json`, `tsconfig.json`, `vitest.config.mts`, `packages/db/package.json`, `README.md`, `AGENTS.md`.
Non-goals: app runtime code, schema, CI jobs, `db:down`/reset, `agent-browser install`, starting `npm run dev`.
Risks: this journal file is also added by spec PR #8; merge #8 first, then merge `main` into this branch and keep this branch's version (it is a superset). The spec file itself is materialized from #8 for reference and is not committed here.

## Progress

PR: #9

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: npm run setup

- [x] 1.1 Step engine and quality-gate inclusions — ba1a524
- [x] 1.2 System adapter and entry points — a557ec7
- [x] 1.3 AGENTS.md — 32c9e83
- [x] 1.4 README — 32c9e83
- [x] 1.5 Manual verification — 23f2d9e

---

## Log

### 2026-12-06 — spec for issue #6 (spec PR, design only)
- Covers: spec with autonomous defaults A1–A5 (no `dev` at the end, TS in `scripts/setup/` via Node type stripping, Node 22.18+, seed detection via `psql` with idempotent fallback, no reset/browser install).
- Decisions/pitfalls: the issue suggested `mikro-orm migration:check`, but that reports entity/schema drift, not pending migrations; the spec uses `migration:pending`. Scope review (fresh subagent): cohesive; merged config inclusions into the first code step (ESLint fails on a missing `scripts/` folder), added AGENTS.md update and `scripts/package.json` `type: module`.
- Remaining: implementation PR (`om-auto-implement-spec`).

### 2026-12-06 — execution plan for the implementation PR
- Covers: execution plan + Progress for `feat/local-setup-installer` (implementation of spec PR #8, closes #6).
- Decisions/pitfalls: same journal continued (one file per task); spec not committed on this branch.
- Remaining: steps 1.1–1.5.

### 2026-12-06 — step 1.1: step engine and quality-gate inclusions
- Covers: `scripts/setup/steps.ts` (six idempotent steps + `runSetup`, all I/O injected) with 27 unit tests; `scripts/` added to root lint, root tsconfig (`allowImportingTsExtensions`, `erasableSyntaxOnly`) and the unit/coverage includes; `migration:pending` script in `@csa/db`; `scripts/package.json` `type: module`.
- Decisions/pitfalls: status lines use words plus symbols (`done`/`skipped`/`failed`), no colours; any uncertain detection falls through to the idempotent command.
- Remaining: 1.2 system adapter + entry points, 1.3 AGENTS.md, 1.4 README, 1.5 manual verification.

### 2026-12-06 — step 1.2: system adapter and entry points
- Covers: `scripts/setup/system.ts` (spawnSync/fs/stdout; npm via shell on Windows; `.env` copy with `COPYFILE_EXCL`), `main.ts`, plain-JS `scripts/setup.mjs` (Node 22.18+ gate, then dynamic `.ts` import), root `"setup"` script; 10 more unit tests, coverage 100 %.
- Decisions/pitfalls: a first real run in this worktree hit "port 5432 is already allocated" (the main checkout's DB) and printed the POSTGRES_PORT hint as designed; column width widened to fit `prerequisites`.
- Remaining: 1.3 AGENTS.md, 1.4 README, 1.5 manual verification (use POSTGRES_PORT, not stopping the main DB).

### 2026-12-06 — steps 1.3–1.4: AGENTS.md and README
- Covers: AGENTS.md (layout tree, root tsconfig scope, coverage scope and unit-test location now include `scripts/`, `npm run setup` in Commands); README Getting Started with `npm run setup` as the recommended path, manual steps kept under "Manual setup (alternative)", Node 22.18+, Scripts table.
- Decisions/pitfalls: none.
- Remaining: 1.5 manual verification.

### 2026-12-06 — step 1.5: manual verification
- Covers: in this worktree (own Compose project/volume, `POSTGRES_PORT=5433`, `.env` port 5433, main DB left running): run 1 → database/migrations/seed `done`; run 2 → every step after prerequisites `skipped`; raw `migration:pending` prints `No pending migrations` and the `psql` count prints `2`, matching the unit-test fakes. Touching `package-lock.json` re-runs `npm install` (lockfile unchanged); no `docker` on PATH → prerequisites `failed` with hint, exit 1; `npm run dev` serves `/` and `/admin` (200, seeded data); missing `.env` → `done — created from .env.example`.
- Decisions/pitfalls: Docker daemon-stopped case simulated by removing the docker CLI from PATH (same code path: `docker info` fails); stopping the real daemon was not done.
- Remaining: full validation gate, review loop.

### 2026-12-06 — review fixes (om-auto-review-pr, independent reviewer: approve, minors only)
- Covers: Docker's own stderr reason in prerequisite failures; Windows npm as one shell string (no DEP0190); Node 23.0–23.5 rejected by the entry gate; root `engines: node >=22.18` (+ lockfile sync); `vendor` table in the keep-in-sync constants; comments on the timestamp heuristic and test casts.
- Decisions/pitfalls: `split()[0] ?? ""` left an unreachable branch under the 100 % gate → `split("\n", 1).join("")`. Declined: hashing the lockfile (timestamp false positives only cost a no-op install). Spec UI example shows `skipped (…)` while code prints `skipped — …`; code kept, spec example is cosmetic.
- Remaining: summary comment, ready flip.

### 2026-12-06 — run complete
- Covers: Progress closed (all steps `[x]`), PR #9 ready and approved by the review pass (comment review; self-approval is impossible on GitHub), journal status `done`.
- Decisions/pitfalls: `set_pipeline_label` needs `PIPELINE_LABELS` exported from `.ai/agentic.config.json`, or it only adds the new label.
- Remaining: merge spec PR #8 first, then this PR (keep this branch's journal on the add/add conflict); afterwards `git mv` the spec to `.ai/specs/implemented/`.


### 2026-12-06 — merge main after spec PR #8, spec to implemented/
- Covers: merged `origin/main` (spec PR #8); resolved the add/add conflict on this journal by keeping this branch's version (main's copy was a strict subset, only `Status:` differed); `git mv` the spec to `.ai/specs/implemented/`; spec path updated in the header, plan `Source doc:` and `scripts/setup/steps.ts`.
- Decisions/pitfalls: none.
- Remaining: required CI checks on the new head, then merge.

### 2026-12-06 — code-review minors (om-code-review: approve, 3 minors + 1 nit)
- Covers: seed-check limitation (`.env` naming another DB in the same container → step skipped) documented in the spec edge cases and README; reason for covering only `scripts/**/*.ts` (`setup.mjs` is the plain-JS version gate) in `vitest.config.mts` and AGENTS.md; three tooling lessons (`migration:check` vs `migration:pending`, Windows `npm.cmd` + DEP0190, ESLint on a missing folder); `tsconfig.json` arrays back on one line.
- Decisions/pitfalls: seed check kept on the Compose default DB (reading `DATABASE_URL` would mean `process.env` outside `env.ts`); documenting the limit was enough.
- Remaining: CI on the new head, then merge.
