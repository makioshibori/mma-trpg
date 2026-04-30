---
name: codebase-search
description: Codebase exploration with Grep, Glob, Read. Use when searching for code patterns, finding files by name, or reading source code in this repository.
---

# Codebase Search

Efficient codebase exploration patterns using built-in tools. The built-in Grep, Glob, and Read tools are faster, require no permission prompts, and handle common filtering automatically.

## Tool Selection

| Task                       | Tool     | Key advantage                                                        |
| -------------------------- | -------- | -------------------------------------------------------------------- |
| Search file contents       | **Grep** | .gitignore-aware (auto-excludes node_modules, .git, build artifacts) |
| Find files by name/pattern | **Glob** | Sorted by modification time                                          |
| Read file contents         | **Read** | Supports images, PDFs, notebooks                                     |

## Grep Patterns

Grep is backed by ripgrep. It respects `.gitignore` by default, so no manual exclusion of `node_modules`, `.git`, or build output is needed.

### Filtering by file type

```
# By type alias (most concise)
Grep(pattern: "JSON\\.parse", type: "ts")

# By glob pattern (flexible)
Grep(pattern: "JSON\\.parse", glob: "*.{ts,tsx}")

# Restrict to a directory
Grep(pattern: "JSON\\.parse", path: "src/api")
```

### Output modes

```
# File paths only (default) — for discovery
Grep(pattern: "export function", type: "ts", output_mode: "files_with_matches")

# Content with context — for understanding
Grep(pattern: "export function", type: "ts", output_mode: "content", -C: 3)

# Match counts — for scoping
Grep(pattern: "TODO", output_mode: "count")
```

### Limiting results

```
# First 10 matches
Grep(pattern: "import.*from", type: "ts", output_mode: "content", head_limit: 10)
```

## Glob Patterns

```
# TypeScript files in src/
Glob(pattern: "src/**/*.ts")

# All test files
Glob(pattern: "**/*.test.{ts,tsx,js}")

# Config files at root
Glob(pattern: "{*.json,*.yaml,*.yml,*.toml}")
```

## Common Exploration Workflows

### Find all usages of a function

```
Grep(pattern: "functionName", type: "ts", output_mode: "content", -C: 2)
```

### Find where a module is imported

```
Grep(pattern: "from ['\"].*module-name", type: "ts")
```

### Discover API endpoints

```
Grep(pattern: "(app|router)\\.(get|post|put|delete)\\(", type: "ts", output_mode: "content")
```

### Find hardcoded secrets

```
Grep(pattern: "(api[_-]?key|secret|password|token)\\s*[:=]\\s*['\"][^'\"]+['\"]", -i: true)
```
