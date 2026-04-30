# ADR-0017: Biome 除去と Prettier への JSON/YAML フォーマッター統合

## Context

テンプレートリポジトリでは Biome を JSON/JSONC のフォーマッター兼リンターとして、
Prettier を YAML フォーマッターとして併用していた（ADR-0015）。
また ADR-0016 では yamlfmt への移行を検討したが、以下の問題が浮上した:

- Biome の用途が JSON フォーマットのみに限定されており、テンプレートとしては過剰
- Biome と Prettier の二重管理（`.prettierignore` で JSON を除外する運用）が複雑
- yamlfmt は単独メンテナで VSCode 拡張の採用率も低く、長期的なリスクがある
- テンプレートは言語非依存を志向しており、JS/TS 固有の Biome の価値が薄い

Prettier は JSON/JSONC と YAML の両方をビルトインでサポートしており、
一本化することでツール数と設定ファイルの削減が可能である。

## Decision

Biome をテンプレートから除去し、JSON/JSONC/YAML のフォーマットを Prettier に統合する。

### 変更内容

- `@biomejs/biome` を devDependencies から削除、`biome.json` を削除
- `.prettierignore` から `*.json` / `*.jsonc` の除外を解除
- `.prettierrc.json` に `"trailingComma": "all"` を追加（Biome 設定の引き継ぎ）
- lefthook: biome フックを削除し、prettier フックの glob を `*.{yml,yaml,json,jsonc}` に拡張
- CI: `biome check` ステップを削除し、prettier ステップの glob を同様に拡張
- VSCode: `biomejs.biome` 拡張を除去、`[json]`/`[jsonc]` の defaultFormatter を
  `esbenp.prettier-vscode` に変更
- `redhat.vscode-yaml` はスキーマ補完用に維持

### Biome の設定引き継ぎ

| Biome 設定                               | Prettier 対応                                         |
| ---------------------------------------- | ----------------------------------------------------- |
| `indentStyle: space`, `indentWidth: 2`   | `useTabs: false`, `tabWidth: 2`（既存設定）           |
| `allowTrailingCommas: true`（パーサー）  | Prettier は `.jsonc` を自動判定（設定不要）           |
| `trailingCommas: none`（フォーマッター） | `"trailingComma": "all"`（ユーザー判断で all を採用） |

## Consequences

### Positive

- JSON/YAML のフォーマットが単一ツール（Prettier）に統合され、設定・運用が簡素化
- `biome.json` と `.prettierignore` での管轄分離が不要になった
- devDependencies が 1 パッケージ減少（Biome のプラットフォーム別バイナリも含め大幅削減）
- VSCode 拡張が 1 つ減少し、開発環境のセットアップが軽量化

### Negative

- Biome の JSON lint ルール（構文検証以上のチェック）は Prettier にない。
  ただしテンプレートレベルでは JSON の lint ルールを活用していなかったため実質的な影響なし
- 下流プロジェクトで JS/TS を追加する際、Biome をプロジェクトレベルで再導入する判断が必要

### Alternatives Considered

- **Biome を維持して yamlfmt を追加（ADR-0016 案）**: yamlfmt の単独メンテナリスクと
  低採用率の VSCode 拡張が懸念。ツール数が増加する方向であり不採用
- **Biome を維持して Prettier で YAML のみ管理（現状維持）**: 二重管理の複雑さが残る。
  Biome の用途が JSON フォーマットのみでは維持コストに見合わない

## Status

Superseded by ADR-0027 — TypeScript 導入に伴い Biome を再導入したため、本 ADR の「Biome 除去」は撤回

## Date

2026-03-18
