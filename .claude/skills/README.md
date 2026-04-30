# Skills

All skills are flat directories under `.claude/skills/<name>/SKILL.md`.

## How Skill Selection Works

Only `name` and `description` from SKILL.md frontmatter appear in the system prompt. Claude decides whether to invoke a skill by matching the description against the current task. Full content loads only after invocation (progressive disclosure). This is why description wording matters more than file content for selection accuracy.

## Skill List

| Skill                 | Description                                       |
| --------------------- | ------------------------------------------------- |
| adr                   | Architecture Decision Records                     |
| agentic-engineering   | Eval-first execution and cost-aware model routing |
| agent-harness         | AI agent action spaces and tool definitions       |
| ai-regression-testing | Regression testing for AI-assisted codebases      |
| api-design            | REST API contract design                          |
| backend-arch          | Backend architecture patterns                     |
| check-github          | External tool/library troubleshooting via GitHub  |
| codebase-search       | Codebase exploration with Grep, Glob, Read        |
| coding-standards      | Universal coding standards (fallback)             |
| data-processing       | Data transformation with miller and yq            |
| hook-handoff          | Human handoff for hook-blocked operations         |
| mcp-server            | Build MCP servers                                 |
| network-debug         | Network debugging with dig/nftables               |
| search-first          | Existing solution discovery before custom code    |
| security-review       | Security review checklist                         |
| session-management    | Session lifecycle and task handoff                |
| ts-build-errors       | Fix TypeScript build/lint errors                  |
| ts-coding-standards   | TypeScript/JavaScript coding standards            |
| ts-deployment         | TypeScript/Node.js deployment and CI/CD           |
| ts-docker             | TypeScript/Node.js Docker patterns                |
| ts-web-patterns       | TypeScript web patterns (React, Next.js)          |

## Adding a New Skill

1. Create `.claude/skills/<name>/SKILL.md` with YAML frontmatter (`name`, `description`)
2. If the skill overlaps with an existing one, add mutual exclusion clauses to both descriptions
3. Keep the directory flat — nested directories are not discovered by Claude Code
