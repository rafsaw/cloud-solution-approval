# `gh label list` returns only 30 labels by default

Date: 2026-12-06
Category: pitfall
Related: issue #6 (filed by `om-prepare-issue`)

## Context
While filing issue #6, the agent checked label existence with `gh label list --json name`, got 30 names and concluded `priority-medium` and `risk-medium` did not exist — so it skipped them. The repo has 43 labels; `gh label list` silently stops at its default `--limit 30`. The tracker descriptor's `label_exists` (`.ai/trackers/github.md`) uses `gh api --paginate .../labels` and was correct — it was bypassed.

## Lesson
Never decide that a label (or any tracker object) is missing from an unpaginated `gh ... list` call: `gh label list`, `gh issue list` and `gh pr list` all cap results (30 by default) without warning.

## What to do next time
- Apply labels only through the guards in `.ai/trackers/github.md` (`apply_label`, `label_exists`), never with hand-written checks.
- If listing by hand, pass `--limit 1000` (or use `gh api --paginate`) and treat a result count equal to the limit as incomplete.
