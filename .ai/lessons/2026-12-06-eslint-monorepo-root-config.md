# One root ESLint config for npm workspaces (boundaries, type-aware rules)

Date: 2026-12-06
Category: tooling
Related: .ai/runs/2026-12-06-engineering-standards-implementation.md

## Context
Adding type-aware typescript-eslint rules and eslint-plugin-boundaries to a monorepo where `npm run lint` runs `eslint` inside each workspace (different cwd per package).

## Lesson
- ESLint 10 looks the config up from each linted file, so a single root `eslint.config.mjs` serves every workspace; `files` patterns are relative to the config file. A per-package config would shadow it.
- Anything resolved against the cwd must be absolute: `boundaries/root-path` and `settings.next.rootDir` are set from `import.meta.dirname`.
- `eslint-import-resolver-typescript` is nested inside `eslint-config-next/node_modules` (npm does not hoist it), so `import/resolver` must reference it by resolved path, not by the name `typescript`.
- eslint-plugin-boundaries 7: element patterns match folders, not files (`mode` is deprecated); the first matching descriptor wins, so a catch-all like `packages/app/src` goes after the more specific ones.
- `pkill -f "<pattern>"` in the same shell command as the pattern kills that shell too; stop test servers by PID.

## What to do next time
Keep one root config; verify new lint rules with deliberately violating temp files in each package before trusting a clean run.
