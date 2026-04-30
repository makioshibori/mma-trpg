---
name: hook-handoff
description: Human handoff protocol for hook-blocked operations. This skill activates automatically when a PreToolUse or PostToolUse hook blocks an operation with a "BLOCKED:" message, or when permissions.deny rejects a tool call. Instead of attempting workarounds, stop immediately and hand off the blocked task to the human with clear instructions for manual execution.
---

# Hook Handoff — Blocked Operation Handoff Protocol

When a hook blocks an operation, stop immediately and hand off to the human.
Never attempt to bypass, work around, or creatively circumvent a hook block.

## Trigger

Activate this protocol when:

- A tool invocation returns a "BLOCKED:" message from any hook
- A tool invocation is rejected by `permissions.deny`
- Any PreToolUse hook exits with a non-zero status preventing tool execution

## Prohibited Responses to a Block

@docs/rules/common/blocked-operation-handoff.md

## Handoff Format

Present the handoff to the human using the structure below.
Use the project's language setting (Japanese explanations, English for hook messages verbatim).
Do not use bold emphasis (`**`). Do not add filler affirmations or trailing questions.

### For Blocked File Edits (Edit/Write/MultiEdit)

```
## Hook Blocked: ファイル編集

ブロックされた操作: [Edit/Write] `<file_path>`
理由: <hook's BLOCKED message verbatim>

### 手動での対応

以下の内容を `<file_path>` に適用する:

<complete file content for files under 100 lines, or a clear diff with 5+ lines of context for longer files>

完了後、教えてください。残りの作業を続行します。
```

### For Blocked Bash Commands

```
## Hook Blocked: コマンド実行

ブロックされた操作: `<exact command>`
理由: <hook's BLOCKED message verbatim>

### 手動での対応

以下のコマンドを実行する:

<exact command to execute>

出力を共有してください。
```

### For Blocked Linter/Formatter Config Changes

```
## Hook Blocked: 設定ファイル変更

ブロックされた操作: [Edit/Write] `<config_file_path>`
理由: <hook's BLOCKED message verbatim>
変更が必要な背景: <why this config change is needed — what code problem prompted it>

### 手動での対応

以下の内容を `<config_file_path>` に適用する:

<complete file content>

NOTE: リンター/フォーマッター設定ファイルの変更です。設定を変える代わりにコードを修正すべきかどうか検討してください。

完了後、教えてください。残りの作業を続行します。
```

## Content Guidelines

- File edits: Provide complete file content for files under 100 lines. For longer files, provide a clearly marked diff with 5+ lines of surrounding context for unambiguous placement.
- Bash commands: Provide the exact command string, not a paraphrased version. Include required environment variables or working directory context.
- Multi-step operations: If the blocked operation is part of a sequence, explain the full sequence and mark which step is blocked.
- Encoding and formatting: Preserve exact whitespace, indentation, and line endings. Use fenced code blocks with the appropriate language tag.

## Post-Handoff Behavior

1. Wait for the human to confirm completion
2. Verify the result if possible (e.g., read the file to confirm the edit was applied)
3. Continue with the remaining work
4. Do not re-attempt the blocked operation automatically
