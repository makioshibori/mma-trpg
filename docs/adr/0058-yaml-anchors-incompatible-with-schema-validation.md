# ADR-0058: YAML アンカーによる DRY 化を採用しない

## Context

`lefthook.yml` で `node_modules/**` の exclude パターンが5箇所に重複しており、`.pnpm-store/**` の追加に伴い YAML アンカー（`&anchor` / `*alias`）で共通化を試みた。

lefthook 自体は標準 YAML パーサーを使用しておりアンカーは正常に動作するが、VS Code の YAML 拡張（vscode-yaml）が SchemaStore から取得した JSON Schema でバリデーションを行う際、アンカー定義のトップレベルキー（例: `.common_excludes`）がスキーマ違反となり、エラーが表示される。

このエラーを回避する方法として以下を検討した:

- `# yaml-language-server: $schema=` で空スキーマを指定 → 空値は無視され SchemaStore にフォールバックする
- ローカルに空スキーマファイル `{}` を配置して参照 → lefthook 固有の補完が失われる
- `.vscode/settings.json` で lefthook.yml だけスキーマを除外 → 編集時に原因不明のエラーとなる

いずれの回避策もトリック的であり、アンカーを使うたびに同様の対処が必要になる。

## Decision

YAML アンカーによるパターン共通化は採用せず、各箇所に exclude パターンを直接記述する。

YAML アンカーは JSON Schema バリデーションと構造的に相性が悪く、SchemaStore 連携が有効な環境では実用的でない。

## Consequences

### Positive

- SchemaStore による補完・バリデーションがそのまま機能する
- 設定ファイルにトリック的な記述が不要
- 各箇所の exclude が自己完結しており、個別に読める

### Negative

- exclude パターンの重複が残る（現在5箇所）
- パターン追加時に複数箇所を修正する必要がある

### Alternatives Considered

- YAML アンカー + 空スキーマ参照: 動作するが補完を失い、不自然
- `.vscode/settings.json` でファイル単位のスキーマ除外: エラー原因が不透明になる
- lefthook の `extends` 機能: hook ごとに exclude を書く必要があり重複は解消しない

## Status

Accepted

## Date

2026-03-23
