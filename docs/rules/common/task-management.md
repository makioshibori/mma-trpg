# Task Management

## Shared Todo File (todo.md)

- `/workspace/todo.md` is a git-ignored shared task list readable and writable by all agents and humans
- Always reference the absolute path `/workspace/todo.md`, even when working in a worktree

### When to read todo.md

- **Session start**: Read `## Doing` and `## Backlog` before beginning any work. Report pending items to the user.
- **Before starting a new task**: Check if the task is already listed; if so, move it to `## Doing`

### When to write todo.md

- **Task started**: Move the item from `## Backlog` to `## Doing`
- **Task completed**: Move the item from `## Doing` to `## Done`
- **New work identified**: Append to `## Backlog` (e.g., discovered issues, follow-up tasks, review findings)
- **Session end / incomplete work**: Move unfinished items from `## Doing` back to `## Backlog` with a brief status note

### Task format

- Not started: `- description` under `## Backlog`
- In progress: move the line to `## Doing`
- Done: move the line to `## Done`
- Append new tasks to the end of `## Backlog`

## Plan File Scope

- Use plan files only for the single task currently in progress
- Register multiple work items (review findings, action item lists) in the task system, not in a plan file
- Embedding multiple items in a plan file risks overwriting unrelated items when the plan is updated
