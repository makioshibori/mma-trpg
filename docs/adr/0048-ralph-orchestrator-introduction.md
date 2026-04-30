# ADR-0048: ralph-orchestrator 導入

## Context

ADR-0044 で ralph-orchestrator の導入が Bun/Node.js 共存問題（`#!/usr/bin/env node` shebang が Bun-only 環境で動作しない）により保留された。ADR-0045 で pnpm + Node.js への移行が完了し、ブロッカーが解消された。

ralph-orchestrator は hat ベースの AI エージェントオーケストレーションフレームワークであり、イベントループ、バックプレッシャーゲート、MCP サーバ機能を提供する。

## Decision

ralph-orchestrator v2.8.0 を devDependencies として導入する。

| 項目 | 決定 |
| ---- | ---- |
| パッケージ | `@ralph-orchestrator/ralph-cli@2.8.0` |
| インストール | `pnpm add -D`（biome, vitest, lefthook と同パターン） |
| 永続化 | `~/.ralph` を Docker volume `persist_ralph` でマウント |
| MCP | `.mcp.json` に stdio サーバとして登録（`pnpm exec ralph mcp serve`） |
| 設定 | `ralph.yml`（`ralph init --backend claude` で生成） |

`npm install -g` ではなく devDependencies を選択した理由:

- lockfile でバージョン固定、`pnpm install` で一括復元
- biome/vitest/lefthook と同じ管理パターンで一貫性がある
- post-create.sh に個別インストールコマンドが不要

## Consequences

### Positive

- 複数エージェントのタスク分散とオーケストレーションが可能になる
- MCP 経由で Claude Code から直接制御可能
- hat collection による柔軟なワークフロー定義

### Negative

- devcontainer の full rebuild が必要（Dockerfile, compose.yml 変更）
- v2.8.1 は minimumReleaseAge 制約により v2.8.0 を採用（7日経過後にアップグレード可能）

## Status

Accepted. Supersedes the deferral in ADR-0044.

## Date

2026-03-21
