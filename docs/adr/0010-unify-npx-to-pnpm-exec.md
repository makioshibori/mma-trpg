# ADR-0010: npx を pnpm exec に統一する

## Context

コードベース内でパッケージバイナリの実行方法が `npx`、`pnpm exec`、暗黙的な `pnpm <cmd>` の3種類混在していた。特に `npx` は devDependencies にないパッケージを暗黙的にダウンロード・実行するため、意図しない動作の原因になりうる。pnpm をパッケージマネージャとして採用しているプロジェクトでは、pnpm のエコシステムに統一すべきである。

`pnpm <cmd>` の短縮形（`exec` なし）も動作するが、pnpm の組み込みコマンドとの名前衝突リスクがあり、公式ドキュメントでも「組み込みコマンドと衝突しない場合のみ」という条件付きで紹介されている。

## Decision

ローカルバイナリの実行は **`pnpm exec <cmd>`** に統一する。

- devDependencies にあるツール: `pnpm exec <cmd>`
- エージェントドキュメント内のコマンド例: `pnpm exec <cmd>`（インストール済み前提）
- 例外: `.claude/settings.json` の `npx -y ccusage statusline` はWSLホストで pnpm が利用できない環境で実行される可能性があるため `npx -y` を維持する

## Consequences

### Positive

- パッケージ実行方法が一貫し、コードベースの可読性が向上する
- `npx` による意図しないパッケージダウンロードのリスクを排除できる
- `pnpm exec` は意図が明確で、`node_modules/.bin` からの実行であることが自明である

### Negative

- `pnpm exec` は `npx` より6文字長い
- 新規コントリビューターが `npx` を使ってしまう可能性がある（レビューで対応）

### Alternatives Considered

- **`pnpm <cmd>`（短縮形）**: 短く書けるが、pnpm 組み込みコマンドとの名前衝突リスクがあり、暗黙的な動作に依存する
- **`pnpm dlx <cmd>`**: 一時ダウンロード用途（`npx -y` 相当）。ローカルインストール済みパッケージには不適切
- **package.json scripts に全て定義**: 管理が煩雑になり、エージェントドキュメント内の汎用的なコマンド例には適用できない

## Status

Accepted

## Date

2026-03-17
