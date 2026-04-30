# ADR-0030: tsconfig.json を Bun 2026年推奨設定に準拠

## Context

ADR-0024 の Bun 移行に伴い tsconfig.json の最低限の設定を行ったが、Bun 公式推奨 tsconfig（2026年版）と照合した結果、いくつかの乖離が見つかった。併せて biome.json と .oxlintrc.json にも軽微な改善を加える。

## Decision

### tsconfig.json

以下の変更を適用する:

| 変更 | 旧値 | 新値 | 理由 |
| ------ | ------ | ------ | ------ |
| `module` | `"ESNext"` | `"Preserve"` | Bun 公式推奨。import/export を変換せずそのまま保持 |
| `types` | `["bun-types"]` | 削除 | `@types/bun` が devDeps にあるため自動解決。`types` フィールドは自動探索を上書きしてしまう |
| `lib` | なし | `["ESNext"]` | 利用可能な API セットの明示宣言 |
| `moduleDetection` | なし | `"force"` | 全ファイルをモジュールとして扱う（スクリプトモード誤認防止） |
| `verbatimModuleSyntax` | なし | `true` | ESM 正当性の保証。型 import に `import type` を要求 |
| `noFallthroughCasesInSwitch` | なし | `true` | switch 文の fallthrough 防止 |
| `noUncheckedIndexedAccess` | なし | `true` | 配列/Record 索引アクセスが `T \| undefined` を返す |
| `noImplicitOverride` | なし | `true` | サブクラスで override キーワードを要求 |
| `noUnusedLocals` | なし | `false` → `true` | 当初 oxlint に委譲していたが、ADR-0031 で oxlint 除去後に `true` へ変更 |
| `noUnusedParameters` | なし | `false` → `true` | 同上 |
| `noPropertyAccessFromIndexSignature` | なし | `false` | Bun 推奨に合わせて明示 off |

### biome.json

- `vcs` セクションに `"defaultBranch": "main"` を追加（`--changed` フラグなど VCS 連携機能で利用）

### .oxlintrc.json（新規作成） — ADR-0031 により oxlint は除去済み

- ~~CLI 引数のみだった oxlint 設定を config file に明示化~~
- ~~`correctness: error`, `suspicious: warn` のカテゴリ設定~~
- ~~`ignorePatterns: ["node_modules"]`~~

### 変更しないもの

- **package.json**: `typescript` の devDependencies 追加は見送り → ADR-0045 で pnpm 移行後に追加済み
- ~~**bunfig.toml**: 現状で十分~~ → ADR-0045 で削除済み
- **jsx/allowJs**: このプロジェクトに JSX や JS ファイルはないため不要

## Consequences

- TypeScript の型チェックがより厳密になり、`noUncheckedIndexedAccess` により配列/Record アクセス時に undefined チェックが強制される
- `verbatimModuleSyntax` により型のみの import は `import type` を使わなければならない（既に全箇所対応済み）
- `module: "Preserve"` により import/export 文がそのまま保持される（元は Bun ESM との整合が理由だが、Node.js + tsx でも同様に有効）
- ~~oxlint の設定が config file で明示化され、チーム内での設定共有が容易になる~~ （ADR-0031 により oxlint 除去済み）

## Status

Superseded by ADR-0047 — tsconfig の module/moduleResolution 設定は ADR-0047 で Node.js ESM に準拠する形に更新。strictness 系オプションは引き続き有効。

## Date

2026-03-19
