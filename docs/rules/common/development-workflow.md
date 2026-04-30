# Development Workflow

Feature implementation follows five phases: research, plan, TDD, review, commit.

## 0. Research and Reuse

Mandatory before any new implementation:

- Search for existing implementations before writing new code
- Check package registries (npm, PyPI, crates.io) before writing utility code
- Consult library documentation to confirm API behavior and version-specific details
- Look for open-source projects that solve 80%+ of the problem
- Prefer adopting or porting a proven approach over writing net-new code

### Research Tool Priority

During the research phase, use tools in this order:

1. GitHub code search: run `gh search repos` and `gh search code` to find existing implementations
2. Library docs: use Context7 MCP or primary vendor documentation
3. WebSearch: use only when GitHub search and primary docs are insufficient

## 1. Plan First

- Create an implementation plan before coding
- Generate planning docs: PRD, architecture, system design, tech doc, task list
- Identify dependencies and risks
- Break down into phases

## 2. TDD Approach

- Write tests first (red)
- Implement to pass tests (green)
- Refactor (improve)
- Verify 80%+ coverage

## 3. Code Review

- Review code immediately after writing
- Follow and fix lint/format/test errors — do not suppress or circumvent them
- Address critical and high issues
- Fix medium issues when possible

## 4. Commit and Push

- Write detailed commit messages
- Follow conventional commits format
  @docs/rules/common/git-workflow.md
