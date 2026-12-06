# shadcn CLI mis-resolved the `utils` alias in the monorepo

Date: 2026-12-06
Category: tooling
Related: .ai/runs/2026-12-06-monorepo-architecture.md

## Context
Running `npx shadcn add badge button card table` inside `packages/ui` (aliases `@csa/ui/lib/utils` in `components.json`) generated `import { cn } from "cn"` and installed the unrelated npm package `cn` as a dependency of `@csa/ui`.

## Lesson
The shadcn CLI can silently rewrite a workspace alias to a bare npm package name and install it.

## What to do next time
After every `shadcn add`, check `git diff packages/ui/package.json` and the generated imports: `cn` must come from `@csa/ui/lib/utils`. Remove any stray dependency (`npm uninstall cn -w @csa/ui`) and fix imports.
