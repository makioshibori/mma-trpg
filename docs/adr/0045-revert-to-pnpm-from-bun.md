# ADR-0045: Bun を撤回し pnpm + Node.js に戻す

## Context

ADR-0024 で Node.js + pnpm から Bun に一本化したが、ADR-0044 で npm エコシステムとの互換性問題が顕在化した。

より根本的な問題として、このワークスペースでは Claude Code 以外に Codex、Cursor 等の複数の coding agent が作業する。Bun + Node.js 共存環境では以下の使い分けが必要になるが、下位 agent にこれを 100% 正しく行わせることは現実的ではない:

- `bun install` vs `npm install` — ロックファイルの二重生成
- `bunx` vs `npx` — 異なるキャッシュからの実行
- `bun test` vs `node --test` — テストランナーの混同
- `bun.lock` vs `package-lock.json` — ロックファイルの競合

どれほど優れた lint ルールや CLAUDE.md の指示を書いても、context を失った agent がランダムに間違える危険を排除できない。ツールチェーンの複雑さは agent の信頼性に直結する。

Bun 移行時の動機（ADR-0024）を再検証すると:

1. **hook を TypeScript で書く前提条件** — Node.js + tsx/vitest でも実現可能
2. **ツールチェーンの簡素化** — 実際には npm エコシステムとの摩擦で複雑化した
3. **起動速度** — 開発ツールの数十 ms の差は実用上無視できる
4. **リスクの低さ** — 当時は正しかったが、CLI ツール追加で前提が変わった

## Decision

Bun を撤回し、pnpm + Node.js に戻す。ADR-0024 を supersede する。

移行範囲:

- **hook スクリプト (4ファイル)**: `Bun.file()`, `Bun.stdin`, `Bun.spawn()` → Node.js 標準 API (`fs`, `process.stdin`, `child_process`)
- **テスト (5ファイル)**: `bun:test` → vitest（API 互換性が高く移行コストが低い）
- **lefthook.yml**: `bunx` → `pnpm exec` (20箇所+)
- **package.json**: scripts の `bun`/`bunx` → `pnpm`/`pnpm exec`、`engines` と `@types/bun` の除去
- **CI workflow**: `oven-sh/setup-bun` → `pnpm/action-setup` + Node.js setup
- **devcontainer**: Bun feature を Node.js feature + pnpm に置換
- **settings.json**: Bun eval 系の deny rules を Node.js 相当に更新
- **設定ファイル**: `bunfig.toml` 削除、`bun.lock` → `pnpm-lock.yaml`

## Consequences

### Positive

- npm エコシステムの CLI ツール（ralph-orchestrator 含む）がそのまま動作する
- 全 agent が迷わない単一のランタイム/パッケージマネージャー環境になる
- `#!/usr/bin/env node` shebang 問題が根本的に解消される
- Node.js エコシステムの成熟したツール群（vitest, tsx 等）を活用できる

### Negative

- 移行作業が大規模（hook スクリプト、テスト、CI、devcontainer 全体に影響）
- `bunx` の起動速度の優位性を失う（実用上は無視できるレベル）
- ADR-0023（hook の Bun 移行）も実質的に撤回となり、再実装が必要

### Alternatives Considered

- **Bun を維持し Node.js を共存させる**: 動作するが、2つのランタイムの使い分けが agent にとって危険
- **Bun を維持し shebang 問題のみ回避**: シンボリックリンク等の場当たり的対策では `node --version` すら動かず不十分
- **npm に戻す（pnpm ではなく）**: pnpm の方が厳密な依存解決（phantom dependency 防止）で安全

## Status

Accepted

## Date

2026-03-20
