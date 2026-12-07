# One-command idempotent local setup (`npm run setup`) — issue #6

Goals:
- Add `npm run setup`: runs README → Getting Started steps in order, skips steps already done, safe to re-run.
- Update README (setup as recommended path, manual steps as alternative) and AGENTS.md.

Spec: [.ai/specs/2026-12-06-local-setup-installer.md](../specs/2026-12-06-local-setup-installer.md)
Status: in-progress

---

## Log

### 2026-12-06 — spec for issue #6 (spec PR, design only)
- Covers: spec with autonomous defaults A1–A5 (no `dev` at the end, TS in `scripts/setup/` via Node type stripping, Node 22.18+, seed detection via `psql` with idempotent fallback, no reset/browser install).
- Decisions/pitfalls: the issue suggested `mikro-orm migration:check`, but that reports entity/schema drift, not pending migrations; the spec uses `migration:pending`. Scope review (fresh subagent): cohesive; merged config inclusions into the first code step (ESLint fails on a missing `scripts/` folder), added AGENTS.md update and `scripts/package.json` `type: module`.
- Remaining: implementation PR (`om-auto-implement-spec`).
