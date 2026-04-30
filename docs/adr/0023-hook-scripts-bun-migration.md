# ADR-0023: Hook スクリプトを Bun (TypeScript) に移行する

## Context

hookスクリプトは現在 bash + jq で実装されている。ADR-0022 で hook-patterns.json への統合を行い、データとロジックの分離は達成したが、bash自体の複雑性が保守上の課題となっている。

具体的な問題:

1. **人間の保守限界** — shellscriptの複雑なパターンマッチング、nameref、配列操作は、日常的にPython/TSを使うチームにとって読み書きが困難
2. **jq呼び出しのオーバーヘッド** — `load_config()` で jq を5回fork しており、ベースラインが14-16ms。Bash allowedケース（全パターン走査）は31ms
3. **車輪の再発明** — JSON解析、パターンマッチング、エラーハンドリングなど、高級言語なら標準機能で済む処理をshellで手書きしている

ベンチマーク結果（2026-03-19計測、n=30）:

| Hook | ケース | 平均 |
|------|--------|------|
| pre-safety-gate | Bash allowed（全パターン走査） | 31ms |
| pre-safety-gate | Bash blocked（早期終了） | 16ms |
| pre-safety-gate | Edit allowed/blocked | 15-16ms |
| pre-linter-guard | Edit allowed/blocked | 14-16ms |
| post-tool-lint | skip | 6ms |

## Decision

hookスクリプトの実行ランタイムを bash + jq から Bun (TypeScript) に移行する。

選定理由:

- **起動速度** — Bun の cold start は約5-10msで、Go（3-5ms）に迫り、Node.js/Deno（30ms前後）より明確に速い
- **TypeScript ネイティブ** — トランスパイル不要、`bun run hook.ts` で即実行
- **JSON処理** — `JSON.parse` 1回で全config読み込み完了。jq 5回fork → 1回のparse に集約
- **Node.js互換** — 既存のnpmエコシステムがそのまま使え、将来の拡張が容易
- **チームの親和性** — TS/JSを書けるメンバーが多く、shellscriptより保守しやすい
- **エコシステムの勢い** — 2024-2025年にかけて採用が拡大しており、長期的な持続性が期待できる

## Consequences

### Positive

- hookの可読性・保守性が大幅に向上（shellの配列操作やnamerefが不要に）
- JSON処理が `JSON.parse` 1回に集約され、全ケースで5-10ms程度に短縮見込み
- 型安全性により、パターン定義のミスをコンパイル時に検出可能
- テストを bats から通常のTSテストフレームワークに統一可能

### Negative

- devcontainer に Bun ランタイムの追加が必要（single binaryで約60MB）
- 移行期間中、bash版とBun版が一時的に共存する可能性
- Bun の Windows native サポートはまだ発展途上（devcontainer内では問題なし）

### Alternatives Considered

- **Go**: 起動速度は最速（3-5ms）だが、チームの学習コストが高く、JSON処理のボイラープレートが多い
- **Deno**: TSがそのまま動くが、起動が25-35msでBunより遅い。エコシステムの採用が伸び悩んでいる
- **Node.js**: 起動が30-40msで現状のbash+jqと同程度。Bunに対する速度メリットがない
- **Python**: 起動が30ms前後。チームに馴染みはあるが、型安全性と起動速度でBunに劣る
- **bash + jq を維持**: パフォーマンスは許容範囲だが、複雑性の増加に伴い保守コストが上昇し続ける

## Status

Superseded by ADR-0045

## Date

2026-03-19
