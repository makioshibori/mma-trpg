# ADR-0033: hook-patterns.json を ISP に基づき分割

## Context

ADR-0022 で全hookパターンを `hook-patterns.json` に統合した。統合により重複管理は解消されたが、運用の中で新たな問題が明らかになった:

1. **変更頻度の不一致**: `linter_guard.files` はツール/設定追加のたびに更新が必要（高頻度）だが、`safety_gate` や `temp_script_guard` 等のセキュリティパターンは不変であるべき（低頻度）
2. **ISP違反**: 2つの独立したhook（safety-gate と linter-guard）が単一の設定ファイルに依存しており、linter-guard の変更が safety-gate パターンを破壊するリスクがある
3. **関心の分離**: safety-gate は攻撃防御インフラ、linter-guard はコーディング規約の強制。異なる関心事が同一ファイルに混在している

## Decision

`hook-patterns.json` を変更頻度と関心事に基づき2ファイルに分割する:

| ファイル | 内容 | 変更頻度 |
|---------|------|---------|
| `safety-gate-patterns.json` | safety_gate, temp_script_guard, write_detection, evasion_detection | 低（不変） |
| `linter-guard-patterns.json` | linter_guard | 高（ツール追加時） |

**型の分割:**

- `HookPatternsConfig` を廃止し、`SafetyGateConfig` と `LinterGuardConfig` の2つのインターフェースに分割
- 各ユーティリティ関数のシグネチャを必要最小限の型に狭める（`checkBashFileTargets` 等は `SafetyGateConfig` のみ受け取る）

**ローダーの分割:**

- `loadConfig()` を廃止し、`loadSafetyGateConfig()` と `loadLinterGuardConfig()` に分割
- 各hookスクリプトは必要なconfigのみをロードする
- `pre-safety-gate.ts` は `safety-gate-patterns.json` のみ読む
- `pre-linter-guard.ts` は両方を読む（共有防御基盤の `checkTempScriptExec` 等に `SafetyGateConfig` が必要なため）

**共有防御基盤の配置:**

`temp_script_guard`, `write_detection`, `evasion_detection` は safety-gate 側に配置する。これらは攻撃検出インフラであり安全性の根幹であるため、変更頻度の低い側に置くのが適切。

## Consequences

### Positive

- linter-guard のファイルリスト変更が safety-gate のセキュリティパターンに影響しない
- 各hookが必要最小限の設定のみに依存する（ISP準拠）
- `SafetyGateConfig` の変更はコードレビューで特に注意すべきファイルとして識別しやすい
- 型レベルで依存関係が明確になり、誤った設定の混在をコンパイル時に検出可能

### Negative

- `pre-linter-guard.ts` は2つのconfigファイルをロードする必要がある（`checkTempScriptExec` 等の共有防御に `SafetyGateConfig` が必要）
- 設定ファイルが1つから2つに増える（ただし各ファイルの責務は明確）

### Alternatives Considered

- **3ファイル分割（shared-defense を独立）**: `temp_script_guard` 等を第3のファイルに分離する案。ファイル数が増えすぎて管理コストが利点を上回ると判断
- **統合維持+コードレビュー運用**: 変更時のレビューで注意する運用案。人的チェックに依存するため、構造的に防ぐ方が確実

## Status

Superseded by ADR-0040

## Date

2026-03-19
