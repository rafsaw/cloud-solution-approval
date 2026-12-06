# Lessons Learned

Long-term memory for AI agents (and humans) working on this project. Read this index **before starting a task**; add to it **after fixing a bug, finding a pitfall, or learning something worth keeping**.

## How it works

- This file is the **index**: one line per lesson, newest at the bottom.
- Details live in `.ai/lessons/YYYY-MM-DD-slug.md` (one file per lesson).
- Small, self-explanatory lessons may live only as an index line (no detail file).
- Do not rewrite or delete old lessons. If a lesson turns out to be wrong, add a new one that supersedes it and mark the old line with `(superseded by <slug>)`.
- Write lessons that are specific and actionable: what happened, why, and what to do differently.

### Index line format

```
- [YYYY-MM-DD] <category> — <one-sentence lesson> → [details](lessons/YYYY-MM-DD-slug.md)
```

Categories: `bug`, `pitfall`, `convention`, `tooling`, `architecture`, `process`.

### Detail file template (`.ai/lessons/YYYY-MM-DD-slug.md`)

```markdown
# <Title>

Date: YYYY-MM-DD
Category: bug | pitfall | convention | tooling | architecture | process
Related: <run journal, spec, commit or PR — optional>

## Context
What was being done, what went wrong or was discovered.

## Lesson
The finding, stated so it can be applied without the context.

## What to do next time
Concrete guidance.
```

## Lessons

<!-- Append new lessons below this line. -->
