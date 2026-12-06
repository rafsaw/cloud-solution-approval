<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project

Cloud Solution Approval — a standalone framework for reviewing and approving cloud solutions proposed by vendors (see `README.md`). Stack: Next.js (App Router), React, TypeScript, Tailwind. Commands: `npm run dev`, `npm run build`, `npm run lint`.

## AI workflow (mandatory)

All AI-related metadata lives in `.ai/`. Following the rules below is **required** for every agent and contributor.

```
.ai/
├── specs/                 Specifications for Spec-Driven Development (SDD)
│   ├── YYYY-MM-DD-slug.md   active specs
│   ├── implemented/         specs whose implementation is complete
│   └── archive/             abandoned / superseded / obsolete specs
├── runs/                  Task journals (one file per task)
│   └── YYYY-MM-DD-slug.md
├── lessons.md             Index of lessons learned (long-term memory)
└── lessons/               Detailed lessons: YYYY-MM-DD-slug.md
```

### Before starting any task

1. Read `.ai/lessons.md` (and the linked detail files relevant to the task).
2. Check `.ai/specs/` for a spec covering the task; if one exists, follow it.
3. Check `.ai/runs/` for an existing journal of this task. If found, read it and **continue in the same file** (also when taking over from another person or session).

### Working principles

- **Plan complex tasks first.** For anything non-trivial (multiple files, new feature, unclear approach) plan before coding (plan mode or a written plan) and get the plan agreed; for larger features capture it as a spec in `.ai/specs/`. If implementation goes sideways, stop and re-plan instead of pushing through.
- **Verify, don't assume.** Every change needs a feedback loop that proves it works: beyond `lint`/`build`, exercise the changed behaviour (run `npm run dev` and check the page/flow, run tests if present). Report what was verified and how; say plainly if something could not be verified.
- **Prefer the elegant fix.** If a fix turns out hacky, scrap it and re-implement cleanly with what you now know rather than layering patches.
- **Fix autonomously.** Given a bug report, failing lint/build or error log, investigate and fix it end-to-end without asking for step-by-step guidance; ask only when a decision is genuinely the user's.
- **Keep context clean.** Delegate broad searches and research to subagents; keep the main session focused on the task.
- **Automate repetition.** A workflow repeated more than a few times should become a committed skill/slash command (e.g. `.claude/commands/`).

### Specs (`.ai/specs/`)

- Naming: `YYYY-MM-DD-slug.md` (date = creation date, slug = lowercase-kebab-case).
- New specs go in `.ai/specs/`. When the implementation is complete, move the spec to `.ai/specs/implemented/`. Specs that are dropped or superseded go to `.ai/specs/archive/`. Keep the filename unchanged when moving (use `git mv`).
- Do not implement behaviour that contradicts a spec; if the spec is wrong or incomplete, update the spec first (or ask) and then implement.

### Run journals (`.ai/runs/`)

One file per task, updated incrementally.

- Create `.ai/runs/YYYY-MM-DD-slug.md` as part of the task's **first commit**. The date is the task's start date. **Never rename the file or create a new one for another session**, even if the work spans several days.
- Keep a **fixed header** at the top of the file: the task goals, a link to the specification (if one exists), and a line `Status: in-progress` or `Status: done`. Update the goals and status in this header. Set `done` only when the task is complete.
- For **every commit**, append a 2–5-line entry at the end of the same file: the date, what this commit covers, decisions or pitfalls encountered, and what remains to be done. Do not change earlier entries. Prepare the entry **before** committing and include it in the **same commit** as the changes it describes. Do not postpone logging until the end of the session.
- Use `.ai/runs/TEMPLATE.md.example` as the starting point.

### Lessons (`.ai/lessons.md` + `.ai/lessons/`)

- **After every correction from the user** (wrong approach, convention violated, mistake repeated), record a lesson so it is not repeated; if it is a general rule, also update this file.
- After fixing a bug, hitting a pitfall, or learning anything worth remembering long-term, add a line to the index in `.ai/lessons.md` and (when it needs more than one sentence) a detail file `.ai/lessons/YYYY-MM-DD-slug.md`. Formats are described in `.ai/lessons.md`.
- Append only; do not rewrite history. Supersede wrong lessons with a new one.
- Commit lessons together with the change that produced them.

### Checklist before every commit

- [ ] Run journal exists and is updated with an entry for this commit (header status correct).
- [ ] Spec moved to `implemented/` if the work completed it.
- [ ] Lessons recorded if anything non-obvious was learned.
- [ ] `npm run lint` (and `npm run build` when relevant) pass, and the changed behaviour was actually exercised.
