# ADR-0031: post-tool-lint hook から oxlint を除去

## Context

post-tool-lint hook の `.ts` 関連テストがタイムアウトする問題を調査した結果、以下が判明した:

- oxlint は git リポジトリ外のファイル（`/tmp/` 等）を処理する際、内部の `gitignore.rs` が panic → SIGABRT を発生させる（約30秒ハング後にクラッシュ）
- テストは `mkdtemp(tmpdir())` で `/tmp/` に一時ファイルを作成するため、oxlint ジョブで必ずクラッシュする
- 本番環境では発生しない（PostToolUse hook はワークスペース内ファイルのみが対象）が、テストが実行不能になる
- oxlint 側の問題は未修正（[oxc-project/oxc#17805](https://github.com/oxc-project/oxc/issues/17805)）
- PostToolUse hook で lint パイプラインを自前実装するコスト（bunx/node 互換性、パス管理、ツール成熟度）を考慮し、スコープを縮小する方針とした

## Decision

- post-tool-lint.json から oxlint ジョブを削除する
- TS/JS の lint は biome check に一本化する
- ジョブ順序を整理: markdown → shell → prettier → biome → toml
- prettier の glob は `*.yml *.yaml *.json *.jsonc` のまま（TS/JS は biome が担当し、競合なし）
- テストファイルから `describe("oxlint diagnostics")` ブロックを削除する

## Consequences

- TS/JS ファイルの PostToolUse lint は biome check のみで実行される
- oxlint が提供していた一部のルール（重複宣言検出など）は PostToolUse 時点では検出されなくなるが、CI やエディタ拡張でカバー可能
- 将来 oxlint が git リポジトリ外ファイルの処理を修正した場合、再導入を検討できる
