# `.ai/` — AI workflow metadata

```
.ai/
├── specs/                 Specifications for Spec-Driven Development (SDD)
│   ├── YYYY-MM-DD-slug.md   active specs (not yet implemented)
│   ├── implemented/         specs whose implementation is complete
│   └── archive/             abandoned / superseded / obsolete specs
├── runs/                  Task journals — one file per task
│   └── YYYY-MM-DD-slug.md
├── lessons.md             Index of lessons learned (long-term memory)
└── lessons/               Detailed lessons
    └── YYYY-MM-DD-slug.md
```

The rules for using these folders are defined in [`AGENTS.md`](../AGENTS.md) (section "AI workflow") and are mandatory for every agent and contributor.
