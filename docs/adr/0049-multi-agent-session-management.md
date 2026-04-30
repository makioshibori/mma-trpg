# ADR-0049: 複数エージェントセッション管理

## Context

ralph-orchestrator v2.8.0 導入（ADR-0048）により、hat ベースのオーケストレーション基盤が整った。次のステップとして、複数 Claude Code セッションの管理ツールと、VS Code 統合ターミナルの UX 問題（複数タブ切替、ATOK IME 相性バグ）を解消するターミナルマルチプレクサを選定する。

## Decision

### セッション管理: ralph-orchestrator 内蔵機能を採用

外部ツール 3 候補を評価し、いずれも不採用とした。

| 候補          | 不採用理由                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------- |
| **ccmanager** | ホストマシン前提の設計。devcontainer 内完結の制約に反する                                    |
| **ralph-tui** | `bun install -g` 必須（ADR-0045 で Bun 撤回済み）。ralph-cli の `tui` サブコマンドと機能重複 |
| **dmux**      | `ralph loops` と機能重複。dmux 固有のセッション管理が ralph と競合する                       |

ralph-cli v2.8.0 が以下を全てカバーするため、追加ツールは不要:

- 並列セッション管理（`ralph loops`）
- hat ワークフロー（`-H builtin:code-assist` フラグで利用）
- TUI/Web ダッシュボード（`ralph tui` / `ralph web`）
- MCP 統合（stdio サーバとして登録済み）

### ターミナル UI: Zellij を採用

| 候補       | 判定   | 理由                                                                   |
| ---------- | ------ | ---------------------------------------------------------------------- |
| **Zellij** | 採用   | Rust 製。ヘッドレス対応。prefix 不要で直感的。KDL レイアウト定義       |
| **tmux**   | 不採用 | インストール済みだが Zellij の方が学習コスト低い（キーヒント常時表示） |

Zellij v0.43.1 を Dockerfile にバイナリダウンロードで追加。KDL レイアウト `claude-multi` で 2 セッション + シェル + モニタータブを定義。

## Consequences

### Positive

- 追加の外部依存なしで複数セッション管理が可能（ralph 内蔵）
- Zellij の KDL レイアウトで再現可能なターミナル環境を提供
- Fish shell abbr で ralph/zellij 操作を短縮入力可能

### Negative

- tmux が Dockerfile に残存するが、Zellij と競合しないため削除は保留
- Zellij バイナリ（約 30MB）が Docker イメージサイズに加算

## Status

Partially superseded by ADR-0050 — ralph tools によるセッション管理は撤回し todo.md + auto-memory に移行。Zellij 採用は引き続き有効

## Date

2026-03-21
