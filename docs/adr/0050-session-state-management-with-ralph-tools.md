# ADR-0050: ralph tools によるセッション間状態管理

## Context

TodoWrite でセッション間タスクを持ち越してきたが、Claude Code の組み込み TaskCreate/TaskList と競合することがあった。より洗練された方法を検討するため、外部ツール 3 候補（mem0、MemOS、claude-mem）を調査したが、いずれも会話記憶/文脈継続が目的でタスク管理は解決しない。またインフラが重く「ツールチェーンは全 agent が迷わない単純さを優先」の方針と衝突する。

ADR-0048 で導入済みの ralph-orchestrator に `ralph tools task`（タスク管理）と `ralph tools memory`（永続メモリ）が組み込まれていることが判明し、追加依存なしで両方の課題を解決できると判断した。

## Decision

セッション間の状態管理に ralph-orchestrator の組み込みツールを採用し、以下の棲み分けを定める。

| レイヤー                | 用途                         | 寿命 |
| ----------------------- | ---------------------------- | ---- |
| Claude Code TaskCreate  | セッション内の作業分解       | 短命 |
| ralph tools task        | セッション間バックログ       | 中期 |
| ralph tools memory      | 学習・決定事項の蓄積         | 長期 |
| Claude Code auto-memory | ユーザー好み・フィードバック | 長期 |

運用手順は `session-management` スキル（`.claude/skills/session-management/SKILL.md`）に記載。

## Consequences

### Positive

- 追加依存なし（ralph-orchestrator は ADR-0048 で導入済み）
- 構造化データ（JSON）で優先度・依存関係・状態遷移を管理できる
- `memory prime --budget` でトークン効率的に文脈注入が可能
- MCP 経由で Claude Code の自然なツール呼び出しとして使える
- TaskCreate との明確な棲み分けにより競合を回避

### Negative

- `.ralph/agent/` は Git 管理外（Docker volume `persist_ralph` で永続化）のため PR レビュー不可
- ralph-orchestrator への結合度が上がる

### Alternatives Considered

- **mem0**: Python 専用、毎書き込みに LLM 呼び出しが必要、タスク管理機能なし
- **MemOS**: Neo4j + Qdrant + Redis が必要でオーバーキル
- **claude-mem**: 文脈継続のみ対応、Bun + Worker daemon の運用負荷、AGPL ライセンス
- **自作ファイル（BACKLOG.md + HANDOVER.md）**: シンプルだが構造化されておらず、ralph tools と機能重複する

## Status

Superseded — ralph tools を取りやめ、todo.md + Claude Code auto-memory に移行。rules/task-management.md および session-management skill が現行の SSOT。

## Date

2026-03-21
