@AGENTS.md
@packages/app/AGENTS.md

# Claude Code notes

`AGENTS.md` (imported above) is the single source of truth for this project, including the **AI workflow** that is mandatory here. Key reminders:

- Before work: read `.ai/lessons.md`, check `.ai/specs/`, and look for an existing journal in `.ai/runs/` (continue it, never start a second one for the same task).
- First commit of a task must include `.ai/runs/YYYY-MM-DD-slug.md` with the header (goals, spec link, `Status: in-progress|done`).
- Every commit must include a new 2–5-line journal entry for that commit — written before committing, never batched at the end.
- Record bug fixes, non-obvious findings and every user correction in `.ai/lessons.md` / `.ai/lessons/`.
- Follow **Working principles** in `AGENTS.md`: plan complex tasks first, verify changes before reporting done.
- Specs live in `.ai/specs/` (`YYYY-MM-DD-slug.md`); move to `implemented/` or `archive/` with `git mv`.
- This is a non-standard Next.js version: read `node_modules/next/dist/docs/` before writing Next.js code.
- Monorepo (npm workspaces): app in `packages/app`, shared code in `packages/core|db|ui` — respect the package rules and dependency direction in `AGENTS.md`.
