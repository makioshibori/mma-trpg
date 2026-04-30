# Toolchain Summary

Updated: 2026-03-26

Current resolved state of the development toolchain after all ADR decisions.

## Formatters and Linters

- TypeScript/JavaScript: Biome (lint + format). Oxlint was removed due to gitignore.rs panic (ADR-0031)
- JSON/JSONC/YAML/Markdown: Prettier (final authority when tools overlap)
- TOML: Taplo
- Shell: shfmt (format) + shellcheck (lint)
- Markdown: markdownlint-cli2

## Testing

- Vitest for TypeScript, bats for shell scripts
- Coverage thresholds: 80%
- Test files co-located with implementation (ADR-0057)

## Hook Execution Model

Two execution contexts share the same lefthook task definitions:

### Pre-commit (git)

Runs on `git commit` via lefthook. All jobs in parallel with `stage_fixed` auto-staging:

1. shfmt, shellcheck, markdownlint-cli2, taplo, biome format, tsc, vitest
2. prettier (runs last as final formatter)

### PostToolUse (Claude Code)

Runs after Edit/Write tool calls via `post-tool-lint.ts`:

1. `lefthook run post-tool-fix` — formatters only (shfmt, markdownlint, taplo, biome, prettier)
2. `lefthook run post-tool-check` — checkers only (shellcheck, markdownlint, taplo, prettier, biome)

## Key Decisions

- Bun was adopted then reverted to pnpm + Node.js due to multi-agent compatibility issues (ADR-0045)
- tsconfig aligned to Node.js ESM: module/moduleResolution = NodeNext (ADR-0047)
- YAML anchors rejected in lefthook.yml to preserve SchemaStore validation (ADR-0058)

## Related ADRs

- ADR-0045: Revert Bun to pnpm + Node.js
- ADR-0047: tsconfig aligned to Node.js ESM
- ADR-0027: TypeScript lint/format with Biome
- ADR-0031: Oxlint removed, Biome handles lint + format
- ADR-0032: PostToolUse lint migrated to lefthook
- ADR-0006: Lefthook pre-commit hooks
