# Cloud Solution Approval

Cloud Solution Approval is a standalone framework for reviewing and approving cloud solutions proposed by vendors.

A vendor submits a set of solution elements:

- **Cloud components** with their versions
- **Code repository**
- **Environments**
- **Team roles** required to build and run the solution

The system shows which elements are already approved and which still need approval, then guides everyone through the approval process.

A solution can be at one of three stages: **POC**, **MVP**, or **Production**.

## Product scope

- **Multiple clients and projects.** The system serves multiple clients (business units) and multiple projects. Data and approvals are scoped per client / project, not only per vendor.
- **Stage drives the process.** The solution stage (POC / MVP / Production) determines the required environments and how strict the approval process is.
- **Local accounts only.** At this stage all users sign in with local accounts managed by this application. Company SSO, Microsoft Entra ID / Active Directory, OIDC and SAML are out of scope for now and may come much later.
- **Not in scope now.** No payments. Cloud cost estimation is a later, nice-to-have feature. Integrations with the cloud tenant and with Azure DevOps / GitHub come later.
- **Details are not defined yet.** The detailed product scope (features, roles, workflow) will be defined in a separate discovery step. Do not assume it.

The current data model (see Architecture) is a technical vertical slice and does not yet reflect clients and projects.

## Tech Stack

- [Next.js](https://nextjs.org/) (App Router, Turbopack) + React + TypeScript
- [PostgreSQL](https://www.postgresql.org/) with [MikroORM](https://mikro-orm.io/) — entities, migrations, seeders, connection pooling
- [Awilix](https://github.com/jeffijoe/awilix) — dependency injection
- [Tailwind CSS](https://tailwindcss.com/) for the frontend (public) pages
- [shadcn/ui](https://ui.shadcn.com/) for the backend (admin) pages
- npm workspaces monorepo
- [Zod](https://zod.dev/) for validation, [pino](https://getpino.io/) for structured logging
- ESLint with type-aware [typescript-eslint](https://typescript-eslint.io/) rules and [eslint-plugin-boundaries](https://www.jsboundaries.dev/) for package and layer boundaries
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) unit tests with a 100% coverage gate; integration tests on an ephemeral PostgreSQL ([Testcontainers](https://testcontainers.com/)) driven by [agent-browser](https://agent-browser.dev/)
- GitHub Actions CI (Node.js 22) on every pull request: lint + typecheck, unit tests, build, integration tests

## Architecture

```
packages/
├── app/   @csa/app   Next.js application (composition root)
├── core/  @csa/core  reusable, framework-agnostic code: domain types, errors, DI helpers
├── db/    @csa/db    MikroORM config, entities, migrations, seeders
└── ui/    @csa/ui    reusable UI components (shadcn/ui) and theme
```

```mermaid
flowchart LR
  app["@csa/app<br/>Next.js pages, services, DI container"] --> core["@csa/core"]
  app --> db["@csa/db"]
  app --> ui["@csa/ui"]
  db --> core
  db --> pg[(PostgreSQL)]
```

**Dependency direction.** `app` depends on `core`, `db` and `ui`; `db` depends on `core`; `core` and `ui` are leaves. Packages are consumed as TypeScript source (no build step) — Turbopack transpiles workspace packages.

**Request flow.** A server component calls `createRequestScope()` (`packages/app/src/server/container.ts`). The Awilix root container holds the MikroORM instance as a singleton (one connection pool per process); each request scope gets its own `EntityManager` fork (`em`) and scoped services such as `SolutionService`, which return plain DTOs to the page.

**Domain model.** `Vendor` 1—n `Solution` 1—n `SolutionElement`. A solution has a stage (POC / MVP / Production) and an approval status; each element (cloud component with version, code repository, environment, team role) has its own approval status. The vocabulary lives in `@csa/core` and is mapped to native PostgreSQL enums in `@csa/db`.

**Frontend vs backend pages.** `src/app/(site)` (public pages, plain Tailwind) and `src/app/(admin)/admin` (admin panel, shadcn/ui from `@csa/ui`) are separate route groups with their own root layouts, so their styles never mix.

**Database changes.** Entities are defined with MikroORM `defineEntity`; every schema change goes through a generated, reviewed migration in `packages/db/src/migrations`.

Architecture rules, design patterns, coding standards and the mandatory AI workflow are described in [`AGENTS.md`](AGENTS.md).

## Getting Started

Requirements: Node.js 22.18+, Docker (with Compose v2).

```bash
npm run setup
npm run dev
```

`npm run setup` checks the prerequisites, then installs dependencies, creates `.env` from `.env.example`, starts PostgreSQL in Docker, applies migrations and loads fictional example data. It is safe to run again at any time: each step is skipped when it is already done (an existing `.env` is never overwritten), and after a failure it prints a hint, so you fix the cause and re-run it. The seed check looks at the default Compose database (`cloud_solution_approval`); if your `.env` points at a different database, run `npm run db:seed` yourself.

### Manual setup (alternative)

The same steps by hand:

```bash
npm install
cp .env.example .env     # database connection, pool and log settings
npm run db:up            # start PostgreSQL in Docker
npm run db:migrate       # apply migrations
npm run db:seed          # load fictional example data
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (public page) and [http://localhost:3000/admin](http://localhost:3000/admin) (admin panel).

## Scripts

| Command | Description |
| --- | --- |
| `npm run setup` | One-command local setup (safe to re-run; skips steps already done) |
| `npm run dev` / `build` / `start` | Run / build / serve the Next.js app |
| `npm run lint` / `typecheck` | Lint / type-check all packages |
| `npm test` / `npm run test:coverage` | Unit tests / unit tests with the 100% coverage gate |
| `npm run test:integration` | Integration tests (needs Docker, `npm run build` and once `npx agent-browser install`) |
| `npm run db:up` / `db:down` | Start / stop local PostgreSQL |
| `npm run db:migration:create` | Generate a migration from entity changes |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Seed fictional example data |

All example data (companies, vendors, projects) is fictional.
