# Rules

These rules apply to every coding agent working in this repository — Claude Code, Codex, Cursor, Opencode, and any others. Follow them unless a more specific rule overrides them.

## How the rules are organized

Rules live in two layers:

```text
rules/
├── common/          # Language-agnostic principles (always loaded)
├── <language>/      # Language-specific rules (add as needed)
```

- common/ defines principles and workflows that apply regardless of language or tooling. Nothing in common/ references a specific agent, editor, or CLI tool.
- Language-specific directories (e.g. `typescript/`) can be added to build on the common layer. They define how the shared principles are implemented with concrete tools, linters, and frameworks for that language.

## Agent-specific rules

Rules that only apply to a particular agent belong in that agent's own configuration directory, not here. Each agent loads the shared rules from `docs/rules/` and supplements them with its own:

| Agent       | Where agent-specific rules live |
| ----------- | ------------------------------- |
| Claude Code | `.claude/rules/`                |
| Codex       | `.codex/` (agents, config)      |

Keep `docs/rules/` free of anything that references a single agent's features or tooling. If a rule only makes sense for one agent, put it in that agent's directory instead.

## When rules conflict

Specificity wins. In order of ascending priority:

1. **common/** — baseline principles (lowest priority)
2. **Language-specific** (e.g. `typescript/`) — overrides common/ for that language
3. **Agent-specific** (e.g. `.claude/rules/`) — overrides both when they conflict
