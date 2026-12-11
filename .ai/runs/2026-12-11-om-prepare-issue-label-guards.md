# Repo-local om-prepare-issue extension: label guards

Goals:
- Add `.ai/skills/om-prepare-issue/SKILL.md` as a repo-local extension of the installed `om-prepare-issue` skill (per-skill local override convention), without editing `.agents/skills/`.
- Enforce that labels are checked and applied only through the `.ai/trackers/github.md` guards (`label_exists`, `apply_issue_label`), never via unpaginated `gh ... list`.

Spec: none
Status: done

---

## Log

### 2026-12-11 — add om-prepare-issue local extension
- Covers: new `.ai/skills/om-prepare-issue/SKILL.md` (references the installed skill, adds the label-guard rule, links lesson `2026-12-06-gh-label-list-default-limit.md`) and this journal.
- Decisions/pitfalls: a missing label is reported and the rest of the issue stays unchanged (no substitute label, no label creation); installed skill files untouched. Docs-only change, no code validation needed.
- Remaining: nothing after the PR is merged.
