# ADR-0024: ランタイム/パッケージマネージャーを Bun に移行する

## Context

現在 runtime に Node.js >=22、パッケージマネージャーに pnpm@10.32.1 を使用している。
プロジェクトには本番JSコードがなく、devDependencies 4つ（prettier, markdownlint-cli2, taplo, lefthook）のみ。

ADR-0023 で hook スクリプトの Bun 移行が提案されており、runtime/パッケージマネージャーの Bun 統一はその前提条件となる。

移行の動機:

1. **ADR-0023 の前提条件** — hook を Bun (TypeScript) で書くには、Bun ランタイムが必要
2. **ツールチェーンの簡素化** — Node.js + corepack + pnpm の3層が Bun 単体に集約される
3. **起動速度** — `bunx` は `pnpm exec` より高速（cold start 5-10ms vs 30-40ms）
4. **リスクの低さ** — 本番JSコードがなく、devDependencies のみの環境で影響範囲が極めて小さい

## Decision

Node.js + pnpm を完全に除去し、Bun に一本化する。

変更範囲:

- devcontainer feature: Node.js → Bun に置換
- パッケージマネージャー: pnpm → bun に置換
- コマンド: `pnpm exec` / `pnpm install` → `bunx` / `bun install` に置換
- lockfile: `pnpm-lock.yaml` → `bun.lock` に置換

## Consequences

### Positive

- ツールチェーンが Bun 単体に簡素化され、devcontainer の構築が高速化
- ADR-0023（hook の Bun 移行）の前提条件が満たされる
- `bunx` による高速なツール実行（lefthook, prettier, markdownlint-cli2, taplo）
- corepack / packageManager フィールドが不要になり、設定が簡潔に

### Negative

- Bun の Node.js 互換性は100%ではないため、将来 Node.js 固有の機能が必要になった場合は再検討が必要
- codex など一部ツールの Bun 互換性が未検証（動作しなければ個別対応）

## Status

Superseded by ADR-0045

## Date

2026-03-19
