# Implement the confirmed engineering standards

Goals:
- Implement the items confirmed in the engineering-standards spec (P2, P3, P4, P5, P8, P9, P10, P14, P15) in code and tooling.
- Write them into `AGENTS.md` as binding rules.
- Leave deferred / "not now" items (P1, P6, P7, P11–P13, P16–P20) untouched.

Spec: [.ai/specs/implemented/2026-12-06-engineering-standards.md](../specs/implemented/2026-12-06-engineering-standards.md)
Status: done

---

## Log

### 2026-12-06 — Implement confirmed engineering standards
- Covers: TypeScript `>=5.9.3 <6.1.0` + stricter tsconfig (`verbatimModuleSyntax`, `noImplicitOverride`, `noFallthroughCasesInSwitch`); Zod env modules (`db/src/env.ts`, `app/src/server/env.ts`, validated at start via `instrumentation.ts`); pino root logger + per-request child logger in the cradle; `onRequestError` logging with `digest`; `DomainError.code` + subclasses; `ActionResult` (core) and `defineAction`; `toSolutionSummaryDto` mapper; `error.tsx` ×2 + `global-error.tsx`; `typedRoutes`, security headers; one root ESLint config with type-aware rules, boundaries and a local client-import rule; `AGENTS.md` sections "Architecture and design patterns" and "Coding standards"; spec moved to `implemented/`.
- Verified: lint, typecheck, build; `next start` serves `/` and `/admin` with the headers; bad `LOG_LEVEL` stops the server at start; DB down → pino error line with digest; temp action/route exercised `defineAction` (valid, field errors, `ConflictError` → result, `__proto__` field, repeated keys); deliberate violations trip every lint rule; MikroORM CLI `migration:check` / seed OK. Error UI in a browser not checked (no browser here).
- Also: the spec run journal header now links the spec in `implemented/`.
- Decisions/pitfalls: the actor check in `defineAction`, `cache-tags.ts` and the shadcn `field` component wait for the auth spec / first tag / first form; HSTS left to the deployment decision; `listSolutions` (provisional slice) still unpaginated.
- Remaining: nothing for the confirmed items; deferred items follow discovery, the auth spec and the CI setup task.
