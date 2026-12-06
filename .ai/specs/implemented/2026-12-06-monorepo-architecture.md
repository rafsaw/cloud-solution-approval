# Monorepo architecture and vertical slice

Date: 2026-12-06
Status: implemented

## Goal

Turn the single Next.js app into an npm-workspaces monorepo with the agreed stack and prove
the whole chain (PostgreSQL → MikroORM → Awilix → Next.js page) with a minimal vertical slice.

## Decisions (agreed with the user)

- **Package manager:** npm workspaces (`"workspaces": ["packages/*"]`), single root `package-lock.json`. No Turborepo for now.
- **Stack:** latest Next.js (App Router) + React + TypeScript; PostgreSQL; MikroORM (migrations, seeder, connection pool); Awilix for DI; Tailwind CSS for frontend (public) pages; shadcn/ui for backend (admin) pages.
- **Packages** (all scoped `@csa/*`, consumed as TypeScript source — no build step, Turbopack transpiles workspace packages):
  - `packages/app` (`@csa/app`) — the Next.js application; composition root (Awilix container wiring, pages, route handlers).
  - `packages/core` (`@csa/core`) — reusable, framework-agnostic parts: domain types/enums, errors, DI helpers. Must not depend on Next.js, React or MikroORM.
  - `packages/db` (`@csa/db`) — data management: MikroORM config, entities, migrations, seeders, ORM bootstrap helpers. Depends on `@csa/core`.
  - `packages/ui` (`@csa/ui`) — reusable UI components (shadcn/ui components live here, plus the `cn` helper). No data access.
- **Dependency direction:** `app → (core, db, ui)`, `db → core`, `ui → (nothing internal)`, `core → (nothing internal)`.
- **Entities:** defined with MikroORM's `defineEntity` helper (no decorators / `reflect-metadata` — works with Next.js SWC/Turbopack without `emitDecoratorMetadata`).
- **Example data:** fictional company, vendor and project names only.

## Vertical slice scope

1. `docker-compose.yml` with PostgreSQL; `.env.example` with `DATABASE_URL`-style settings.
2. MikroORM config (pool size, migrations path, seeder path) usable both by the CLI and the app.
3. Entities: `Vendor`, `Solution` (stage: POC/MVP/Production, approval status), `SolutionElement` (kind: cloud component / repository / environment / team role, optional version, approval status).
4. Initial migration generated from the entities; seeder with fictional data.
5. Awilix container in `@csa/app` (`orm` singleton, request-scoped `em` fork, `SolutionService`).
6. Public page `/` (plain Tailwind) and admin page `/admin` (shadcn/ui components from `@csa/ui`) that read seeded data.
7. Root scripts: `dev`, `build`, `lint`, `db:up`, `db:migrate`, `db:migration:create`, `db:seed`.
8. `AGENTS.md` documents all these assumptions; `README.md` gets architecture notes.

## Out of scope

Authentication, approval workflow actions (mutations), tests framework.

## Acceptance

- `npm run lint` and `npm run build` pass from the repo root.
- `npm run db:up && npm run db:migrate && npm run db:seed` works on a clean database.
- `/` and `/admin` render the seeded data under `npm run dev`.
