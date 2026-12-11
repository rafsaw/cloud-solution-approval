---
name: om-prepare-issue
description: Repo-local extension of the installed om-prepare-issue skill for Cloud Solution Approval — adds label-guard discipline on top of it.
---

# om-prepare-issue — repo-local extension

This is a **repo-local extension**, not a replacement. Follow the installed skill in full:

@.agents/skills/om-prepare-issue/SKILL.md

(Where `@`-imports are not expanded, read `.agents/skills/om-prepare-issue/SKILL.md` and honor it.) The convention for local overrides is described in `.agents/skills/om-setup-agent-pipeline/references/agentic-setup.md` ("Per-skill local overrides"). The rules below add to the installed skill; they do not relax any of its safety rules.

## Additional rule: labels only through the tracker guards

- Check and apply labels **only** through the guards defined in `.ai/trackers/github.md`: `label_exists` to check, `apply_issue_label` to apply. Do not write your own label checks or call the labels API directly.
- **Never** decide that a label is missing based on `gh label list`, `gh issue list` or `gh pr list` run without pagination — they return 30 results by default and truncate silently. `label_exists` paginates (`gh api --paginate`) and is the only source of truth.
- If a label really does not exist (`label_exists` returns false), **report it** to the user (name the label and the issue) and **keep the rest of the issue unchanged** — still apply the other labels, keep the title, body and label rationale as planned. Do not substitute a different label and do not create the missing label.

Why: on issue #6 an unpaginated `gh label list` returned 30 of 43 labels and `priority-medium` / `risk-medium` were wrongly skipped as "missing" — see the lesson [`.ai/lessons/2026-12-06-gh-label-list-default-limit.md`](../../lessons/2026-12-06-gh-label-list-default-limit.md).
