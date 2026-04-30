# ADR-0032: post-tool-lint を lefthook ベースに移行

## Context

PostToolUse hook の `post-tool-lint.ts` は、独自の glob マッチング、シェルエスケープ、JSON config パース、ジョブ実行ループを実装していたが、バグが多く保守コストが高かった。lefthook (v2.1.4) は `lefthook run <任意名>` でカスタムタスクグループを手動実行できるため、これをタスクランナーとして活用し、カスタムコードを大幅に削減する。

ADR-0019 では lefthook は「git hook イベント向けでありアーキテクチャ不一致」として不採用としたが、`lefthook run` のカスタムグループ機能により任意のタスク実行が可能であることが判明した。

## Decision

- `lefthook.yml` に `post-tool-fix`（フォーマッター）と `post-tool-check`（リンター）の2グループを定義
- `post-tool-lint.ts` を lefthook を呼び出す thin wrapper (~48行) に書き換え
- `post-tool-lint.json` を削除（設定は `lefthook.yml` に統合）
- `hook-utils.ts` から不要になった `PostToolLintConfig`, `LintJob` 型定義と `shellEscape()` 関数を削除
- テストを lefthook 経由のインテグレーションテストに書き換え

### 技術的ポイント

- `--file` フラグでファイルパスを渡し、lefthook の glob フィルタリングに委譲
- `--force` は使用しない（glob にマッチしないジョブが引数なしで実行されるため）
- fix は `LEFTHOOK_OUTPUT=false` で出力を抑制
- check は exit code で成否判定し、失敗時のみ `execution_out` を取得

## Consequences

### Positive

- カスタムコードの大幅削減: glob マッチング、シェルエスケープ、config パース、ジョブループがすべて不要に
- pre-commit と post-tool-lint のジョブ定義が `lefthook.yml` に統一され、一覧性が向上
- lefthook の並列実行・glob フィルタリング・exclude パターンをそのまま活用

### Negative

- `bunx lefthook run` の起動オーバーヘッド（fix + check で2回実行）
- lefthook への依存度が増加

## Status

Accepted (supersedes ADR-0019)

## Date

2026-03-19
