# Task Management (Claude Code)

@docs/rules/common/task-management.md

## Session Tasks (TaskCreate / TaskUpdate)

- Create individual work items with `TaskCreate`
- Update status with `TaskUpdate` on completion
- Check incomplete tasks with `TaskList` at session start
- Decompose work at a granularity completable within one session

## Relationship to todo.md

| Scope                      | Tool                        | When                                             |
| -------------------------- | --------------------------- | ------------------------------------------------ |
| Intra-session fine-grained | `TaskCreate` / `TaskUpdate` | Breaking down and tracking implementation steps  |
| Cross-session handoff      | `/workspace/todo.md`        | Registering tasks, state transitions, completion |

### Proactive usage

- **Session start**: Read `/workspace/todo.md` and report pending items to the user
- **Task start**: Move the target task to `## Doing`
- **Task complete**: Move the task to `## Done`; append follow-up tasks to `## Backlog` if any
- **Before session end**: Move unfinished work back to `## Backlog` with a brief status note
