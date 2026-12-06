# Engineering standards spec (tech stack, coding standards, design patterns)

Goals:
- Research the best-fit additions to the fixed stack (auth, validation, forms, testing, logging, lint/format, CI, authorization, workflow) for the project described in `README.md`.
- Capture the result as a spec: tech stack, engineering standards, coding standards, design patterns.
- Leave decisions that belong to the user as explicit proposals to confirm; leave product design to discovery and testing / CI to the CI setup task.

Spec: [.ai/specs/implemented/2026-12-06-engineering-standards.md](../specs/implemented/2026-12-06-engineering-standards.md)
Status: done

---

## Log

### 2026-12-06 — Draft engineering-standards spec
- Covers: `.ai/specs/2026-12-06-engineering-standards.md` (stack additions, layering, mandatory patterns, coding/testing/security standards, tooling, CI, five-phase rollout). No code or `AGENTS.md` changes.
- Decisions/pitfalls: Next.js rules taken from the bundled 16.5 docs; versions from npm on 2026-12-06. No stable MikroORM 7 auth adapter exists (D3); TypeScript must stay `<6.1` because typescript-eslint and eslint-config-next cap there; experimental Next flags (`authInterrupts`, `taint`, `typedEnv`) not adopted.
- User correction (same day, before the first commit): authentication is local accounts only for all users — no SSO / Entra ID / OIDC / SAML. Updated the spec (section 2, 3.3, 3.4, 5.6, 9, phase 4, D2), added "Authentication scope" to `README.md`, recorded a lesson. Better Auth re-checked against its docs and kept (email + password, admin plugin, rate limiting, breached-password check); hand-rolled sessions remain the fallback.
- Second user correction (same day, before the first commit): the draft decided things nobody confirmed. Rewrote the spec with status labels (Fixed / Docs / Proposal / Open / CI task); product design (tenancy, roles, workflow shape, account management) moved to open questions O1–O5; test tools, CI pipeline and branch protection left to the separate CI setup task (only general testing principles and research facts kept); every recommendation is now a proposal P1–P20 requiring explicit confirmation. `README.md`: new "Product scope" section (multi-client / project scoping, stage drives environments and strictness, local accounts, no payments, integrations later, discovery pending) replacing "Authentication scope". Lesson recorded.
- User decisions (same day): confirmed P2, P3, P4, P5, P8, P9, P10, P14, P15; P1 changed to "stay on Node.js 22, decide with the CI setup task"; P6 / P7 deferred to discovery and the auth spec; P19 to the CI setup task; P11, P12, P13, P16, P17, P18, P20 not now. Spec section 11 records this and section 10 became a status table. `AGENTS.md`: new "Provisional until product discovery" note (domain model, `ApprovalStatus` values, route-group descriptions).
- Remaining: nothing implemented by design; confirmed items wait for tasks the user starts; discovery answers O1–O5; CI setup is a separate task. Not yet committed, at the user's request.

### 2026-12-06 — Commit the engineering-standards spec
- Covers: first commit of this task — the spec with the user's decisions (section 11), `README.md` "Product scope", `AGENTS.md` "Provisional until product discovery", and the lessons from the two user corrections.
- Decisions/pitfalls: committed on branch `feat/engineering-standards` together with the implementation task, which follows in a separate commit with its own journal.
- Remaining: nothing for this task; the confirmed items are implemented in `.ai/runs/2026-12-06-engineering-standards-implementation.md`.
