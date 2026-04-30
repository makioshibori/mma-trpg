# Model Selection Strategy

## Tier Guidelines

- Fast/lightweight tier (e.g., Haiku): frequent invocation, pair programming, worker agents in multi-agent systems
- Standard tier (e.g., Sonnet): main development work, orchestrating multi-agent workflows, complex coding tasks
- Deep reasoning tier (e.g., Opus): complex architectural decisions, maximum reasoning requirements, research and analysis

## Context Window Management

Avoid the last 20% of context window for:

- Large-scale refactoring
- Feature implementation spanning multiple files
- Debugging complex interactions

Lower context sensitivity tasks:

- Single-file edits
- Independent utility creation
- Documentation updates
- Simple bug fixes
