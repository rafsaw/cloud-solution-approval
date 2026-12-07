# Lesson: `gh label list` default limit hid existing labels

Goals:
- Record why `om-prepare-issue` wrongly skipped `priority-medium` / `risk-medium` on issue #6 (unpaginated `gh label list`, capped at 30), so the pitfall is not repeated.

Spec: none
Status: done

---

## Log

### 2026-12-06 — record gh label list pitfall
- Covers: index line in `.ai/lessons.md` and detail file `.ai/lessons/2026-12-06-gh-label-list-default-limit.md`; labels on issue #6 were fixed directly on the tracker via the descriptor's `apply_label` guard.
- Decisions/pitfalls: cause was the agent's own command, not the skill or the tracker descriptor (`label_exists` paginates); installed skill files left untouched as requested.
- Remaining: nothing.
