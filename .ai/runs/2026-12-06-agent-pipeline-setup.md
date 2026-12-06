# Agent pipeline setup (Open Mercato `om-*` skills)

Goals:
- Configure `.ai/agentic.config.json` for the installed `om-*` skills (tracker `github`, browser `agent-browser`, validation gate, labels, QA gate).
- Install the tracker and browser descriptors (`.ai/trackers/github.md`, `.ai/browsers/agent-browser.md`) and create the label taxonomy on GitHub.
- Generate the missing project docs derived from this repo: `SDLC.md`, `CODE_REVIEW.md`, `BACKWARD_COMPATIBILITY.md`.
- Reconcile the pipeline's run plans with the `.ai/runs/` journal convention in `AGENTS.md`.

Spec: none (one-time tooling setup via the `om-setup-agent-pipeline` skill)
Status: done

---

## Log

### 2026-12-06 — configure the agent PR pipeline
- Covers: `.ai/agentic.config.json`, tracker/browser descriptors, `.gitkeep`s for `.ai/analysis|scripts|qa`, `.gitignore` entries for QA state, `SDLC.md`, `CODE_REVIEW.md`, `BACKWARD_COMPATIBILITY.md`, a note in `AGENTS.md` on pipeline runs; 33 pipeline labels created on GitHub (`bug`, `documentation` existed and were left as-is).
- Decisions: validation gate = lint, typecheck, test:coverage, build — `test:integration` (Docker) stays CI-only, noted in `SDLC.md`; `paths.runs` = `.ai/runs`, a pipeline plan/run folder is the task journal; QA gate on; automerge `prepare-and-merge`, no trusted authors.
- Remaining: nothing for this task; pipeline is ready (start with `om-help` or `om-auto-create-pr`). Cross-skill coverage check passed (`SKILL_COVERAGE_OK`, 77 skills).
