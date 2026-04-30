# ADR-0027: TypeScript Linter / Formatter / Test Coverage 導入

## Context

ADR-0023/0024 により Bun + TypeScript への移行が完了し、`.claude/hooks/*.ts` と `tests/hooks/*.ts` に実際の TS コードが存在する。しかし TS 用の linter/formatter が未整備のため、コード品質を自動で担保する仕組みがない。

ADR-0017 では「テンプレートは言語非依存であり Biome の価値が薄い」として Biome を除去したが、現在は TS コードが存在するため前提が変わった。

## Decision

2 層アーキテクチャを導入する:

- **Biome**: TypeScript フォーマッター専用（linter 無効）
- **Oxlint**: TypeScript リンター

| レイヤー    | ツール                               | 目的                           |
| ----------- | ------------------------------------ | ------------------------------ |
| PostToolUse | Biome format → Oxlint                | 編集直後の自動整形 + 高速 lint |
| Pre-commit  | Biome format → Oxlint → tsc --noEmit | 全ファイル lint + 型チェック   |
| Test        | bun test --coverage                  | カバレッジ閾値付きテスト       |

Prettier は引き続き JSON/YAML を担当（スコープ重複なし）。

ADR-0017 を部分的に supersede する（TS コードに対する Biome フォーマッター再導入のため）。

## Consequences

### Positive

- TypeScript コードの一貫したフォーマットが自動で保証される
- Oxlint による高速な lint チェックでコード品質が向上する
- PostToolUse hook による即時フィードバックで開発体験が向上する
- カバレッジ閾値によりテスト品質を継続的に維持できる

### Negative

- devDependencies に @biomejs/biome と oxlint が追加される
- Biome（formatter）と Prettier（JSON/YAML）の 2 つのフォーマッターが共存する

### Alternatives Considered

- **Biome で lint も統合**: Oxlint の方が高速かつルールが豊富なため分離を選択
- **Prettier で TS もフォーマット**: Biome の方が高速であり、TS 専用ツールとして適切
- **ESLint 採用**: Oxlint の方が大幅に高速

## Status

Accepted — ただし Oxlint は ADR-0031 で撤回（gitignore.rs パニックにより除去）。現在は Biome 単独で lint/format を担当

## Date

2026-03-19
