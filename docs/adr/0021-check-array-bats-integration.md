# ADR-0021: post-tool-lint.json の check フィールド配列化と bats テスト統合

## Context

PostToolUse hook として `post-tool-lint.sh`（lint/format）と `post-bats-run.sh`（BATS テスト実行）が同じトリガー（Write|Edit|MultiEdit）で並行して動いていた。両スクリプトはファイルパス抽出・存在チェック・JSON 出力フォーマットのロジックが重複しており、テストランナーを他言語に追加する際にスクリプトを新規作成する必要があった。

ADR-0019 で導入した JSON 設定駆動ランナーの `check` フィールドは文字列のみ対応だったため、1 ジョブにつき 1 つの check コマンドしか定義できなかった。

## Decision

`post-tool-lint.json` の `check` フィールドを配列にも対応させ、`post-bats-run.sh` の BATS テスト実行を shell ジョブの check の一要素として組み込む。

### 変更点

- **`check` フィールドの配列対応:** `jq` で `type` を判定し、配列なら各要素を順次実行、文字列なら従来どおり実行（後方互換）
- **shell ジョブの check 配列化:** `["shellcheck -x -P SCRIPTDIR {file}", "bats tests/"]`
- **`post-bats-run.sh` の廃止:** ロジックが `post-tool-lint.sh` に統合されたため削除
- **`settings.json` のエントリ削減:** PostToolUse hook から `post-bats-run.sh` のエントリを削除

### 後方互換性

- 文字列の `check` フィールドは従来どおり動作する（markdown, prettier, toml ジョブ）
- 配列の場合のみ新しいパスを通るため、既存ジョブへの影響なし

## Consequences

### Positive

- hook スクリプトが 1 つに統合され、ロジックの重複を排除
- `settings.json` の PostToolUse hook エントリが 1 つに削減
- 新しい check コマンドの追加は JSON 配列に要素を追加するだけで完了
- テストランナーの他言語対応が容易（例: `pytest` を python ジョブに追加）

### Negative

- `check` フィールドの型が `string | string[]` の union になり、設定の型が複雑化
- 配列内の check コマンドは順次実行のため、並行実行に比べて遅くなる可能性

## Status

Accepted

## Date

2026-03-19
