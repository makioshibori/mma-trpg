---
name: session-management
description: Session lifecycle — start procedures, state persistence, task handoff across sessions. Activate at session start or before session end.
---

# Session Management

## Session Start

1. `/workspace/todo.md` の `## Doing` セクションを確認し、前セッションからの引き継ぎタスクを把握
2. `TaskList` でセッション内の未完了タスクを確認
3. auto-memory から直近の decisions/patterns を参照

## Session End

1. 未完了の作業を `/workspace/todo.md` の `## Backlog` に追記
2. セッション中の重要な決定事項・学習を auto-memory に保存

## Persistence Layer Responsibilities

| Layer                    | Purpose                      | Lifespan |
| ------------------------ | ---------------------------- | -------- |
| Claude Code `TaskCreate` | Intra-session work breakdown | Short    |
| `/workspace/todo.md`     | Cross-session backlog        | Medium   |
| Claude Code auto-memory  | Decisions, patterns, prefs   | Long     |
