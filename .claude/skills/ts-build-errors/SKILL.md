---
name: ts-build-errors
description: Fix TypeScript build errors — tsc diagnostics, tsconfig issues, Biome lint errors, pnpm dependency resolution, Next.js cache recovery. Use when a TypeScript build or lint command fails.
---

# TypeScript Build Error Patterns

TypeScript-specific build error resolution patterns for Node.js projects.

## When to Activate

- TypeScript compilation errors (`tsc --noEmit` fails)
- Next.js build failures
- Biome lint errors in TypeScript files
- pnpm dependency resolution issues

## Diagnostic Commands

```bash
pnpm exec tsc --noEmit --pretty
pnpm exec tsc --noEmit --pretty --incremental false   # Show all errors
pnpm run build
pnpm exec biome lint .
```

## Common TypeScript Errors

| Error                            | Fix                                                       |
| -------------------------------- | --------------------------------------------------------- |
| `implicitly has 'any' type`      | Add type annotation                                       |
| `Object is possibly 'undefined'` | Optional chaining `?.` or null check                      |
| `Property does not exist`        | Add to interface or use optional `?`                      |
| `Cannot find module`             | Check tsconfig paths, install package, or fix import path |
| `Type 'X' not assignable to 'Y'` | Parse/convert type or fix the type                        |
| `Generic constraint`             | Add `extends { ... }`                                     |
| `Hook called conditionally`      | Move hooks to top level                                   |
| `'await' outside async`          | Add `async` keyword                                       |

## Quick Recovery

```bash
# Clear all caches
rm -rf .next node_modules/.cache && pnpm run build

# Reinstall dependencies
rm -rf node_modules pnpm-lock.yaml && pnpm install

# Fix Biome auto-fixable
pnpm exec biome lint . --fix
```

## Success Metrics

- `pnpm exec tsc --noEmit` exits with code 0
- `pnpm run build` completes successfully
- No new errors introduced
- Minimal lines changed (< 5% of affected file)
