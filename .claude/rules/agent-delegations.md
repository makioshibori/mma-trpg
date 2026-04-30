# Development Agent Delegations

Agent definitions for development workflows.

## Development Workflow Agents

| Workflow Step | Agent                    | When to Use                                             |
| ------------- | ------------------------ | ------------------------------------------------------- |
| Planning      | **planner**              | Before implementing complex features                    |
| TDD           | **tdd-guide**            | Before starting new features, bug fixes, or refactoring |
| Code Review   | **code-reviewer**        | Immediately after writing or modifying code             |
| Security      | **security-reviewer**    | After writing auth, API, or input-handling code         |
| Build Errors  | **build-error-resolver** | When build fails or compile errors occur                |
| Refactoring   | **refactor-cleaner**     | For dead code removal and consolidation                 |
| Architecture  | **architect**            | For system design and architectural decisions           |

## Caller Responsibilities

Read-only agents (code-reviewer, security-reviewer) do not have Bash access. When spawning them, the caller must include any command output they need in the prompt:

- **code-reviewer** — Provide `git diff` output in the prompt
- **security-reviewer** — Run `pnpm audit` / linter beforehand and include results in the prompt
