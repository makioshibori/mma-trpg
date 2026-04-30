# Hooks System

## Role

Hooks are for workflow automation only. The primary security layer is bubblewrap (ADR-0043).

- Primary security → bubblewrap (kernel-level enforcement, not modifiable by Claude)
- Workflow automation → Hooks (lint/format and other dev support)

## Hook Types

- **PreToolUse**: Before tool execution (parameter validation, transformation)
- **PostToolUse**: After tool execution (auto-format, lint checks)
- **Stop**: On session end (final verification)

## Design Principles

- Hooks are file-based and modifiable by Claude, making them structurally unsuitable as a primary security layer
- Security constraints belong in bubblewrap bind mounts or permissions.deny
- Hooks run dev support tasks (lint/format/notifications) only

## Current Hook Configuration

| Hook                  | Type        | Purpose                      |
| --------------------- | ----------- | ---------------------------- |
| `post-tool-lint.ts`   | PostToolUse | Auto lint/format after edits |
| `pre-linter-guard.ts` | PreToolUse  | Protect linter config        |

## When an Operation is Blocked

@docs/rules/common/blocked-operation-handoff.md
