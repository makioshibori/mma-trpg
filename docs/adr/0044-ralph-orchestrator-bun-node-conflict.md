# ADR-0044: ralph-orchestrator 導入で発覚した bun/node 共存問題

## Context

ralph-orchestrator CLI (`@ralph-orchestrator/ralph-cli`) を devDependencies に追加したところ、`ralph` コマンドが実行できなかった。

原因: ralph-cli の bin エントリ (`run-ralph.js`) が `#!/usr/bin/env node` shebang を使用しているが、ADR-0024 で Node.js を除去して Bun に一本化したため、`node` が PATH に存在しない。

`bunx ralph` や `bun node_modules/.bin/ralph` 経由であれば動作する。これは Bun が `bun run`/`bunx` 実行時に node が PATH にない場合、一時ディレクトリに `node → bun` シンボリックリンクを自動作成する仕組みによる。しかしこの自動メカニズムは lefthook や git hook からの直接実行時には機能しない。

調査の結果、npm エコシステムの CLI ツールの大多数が `#!/usr/bin/env node` shebang を使用しており、この問題は ralph-orchestrator に限らず、Bun-only 環境で npm CLI ツールを追加するたびに再発することが判明した。

検討した回避策:

1. `ln -s $(which bun) ~/.local/bin/node` — シンボリックリンクで bun を node として公開
2. devcontainer に Node.js feature を追加して共存させる

シンボリックリンク案は `node --version` すら動作せず（Bun の node 互換ラッパーは REPL や `--version` に非対応）、node の完全な代替にはならなかった。Node.js 共存案は動作するが、bun/node、bunx/npx の使い分けという新たな複雑性を生む。

## Decision

ralph-orchestrator の導入は一旦保留し、根本原因であるランタイム戦略（ADR-0024 の Bun 一本化方針）を再評価する。この再評価は ADR-0045 で行う。

## Consequences

### Positive

- Bun-only 環境における npm エコシステム互換性の限界が明確になった
- 場当たり的な回避策（シンボリックリンク、Node.js 共存）を避け、根本的な解決に進む判断ができた

### Negative

- ralph-orchestrator の導入が遅延する

### Alternatives Considered

- **`node → bun` シンボリックリンク**: `node --version` が動作せず、node としての互換性が不十分
- **Node.js feature の追加（bun/node 共存）**: 動作するが、複数ランタイムの使い分けが複雑になり、下位 agent が混同するリスクが高い

## Status

Accepted

## Date

2026-03-20
