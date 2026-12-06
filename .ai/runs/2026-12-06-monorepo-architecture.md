# Monorepo architecture and vertical slice

Goals:
- Convert the repo into an npm-workspaces monorepo: `packages/app` (Next.js), `packages/core`, `packages/db`, `packages/ui`.
- Set up PostgreSQL + MikroORM (pool, migrations, seeder), Awilix DI, Tailwind for frontend pages, shadcn/ui for backend pages.
- Prove the chain with a vertical slice (entities, migration, fictional seed data, `/` and `/admin` pages).
- Document all assumptions in `AGENTS.md` and architecture notes in `README.md`.

Spec: [.ai/specs/implemented/2026-12-06-monorepo-architecture.md](../specs/implemented/2026-12-06-monorepo-architecture.md)
Status: done

---

## Log

### 2026-12-06 — Monorepo scaffold, data layer, DI, admin/public pages, docs
- Covers: npm workspaces + `@csa/{app,core,db,ui}`; MikroORM 7 (`defineEntity`, Vendor/Solution/SolutionElement, initial migration, idempotent fictional seeder, docker-compose Postgres); Awilix container with singleton `orm` + request-scoped `em`; `(site)` Tailwind and `(admin)/admin` shadcn root layouts; AGENTS.md/README.md/CLAUDE.md.
- Decisions/pitfalls: user chose npm workspaces + working vertical slice; separate root layouts keep shadcn theme out of public pages; one root `.env` loaded by next.config and the MikroORM CLI; shadcn CLI installed bogus `cn` package (removed, lesson added).
- Verified: clean `db:up → db:migrate → db:seed`, `migration:check` clean, `lint`, `typecheck`, `build` pass; `npm run dev` served `/` and `/admin` with seeded data and the right CSS per layout.
- Remaining: none for this task (next: auth, approval workflow mutations, tests).
