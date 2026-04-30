# ADR-0019: PostToolUse Hook を JSON 設定駆動の汎用ランナーに統合

## Context

PostToolUse hook は従来、ツールごとに個別の bash スクリプト（`post-md-lint.sh`, `post-bash-lint.sh`）で実装していた。Biome 削除・Prettier 統合（ADR-0017）に伴い Prettier（YAML/JSON）と Taplo（TOML）を追加する必要が生じたが、このまま個別スクリプト方式を続けるとファイルが増殖し、各スクリプト間でロジックが重複する。

また、lefthook への統合も検討したが、lefthook は git hook イベント向けであり、Claude Code の agent イベント（PostToolUse）とはアーキテクチャが不一致のため不採用とした。

## Decision

JSON 設定ファイル（`post-tool-lint.json`）にジョブ定義を宣言的に記述し、汎用ランナー（`post-tool-lint.sh`）が設定を読み取って実行する方式に統合する。

- **設定形式:** JSON（`jq` のみで完結し `yq` 依存を排除）
- **glob パターン:** スペース区切りで列挙（`*.sh *.bash *.bats`）。bash `case` でそのままマッチ可能。ブレース展開（`*.{sh,bash}`）は `case` の変数展開と相性が悪いため回避
- **ジョブ構造:** 各ジョブに `glob`（対象パターン）、`fix`（自動修正コマンド）、`check`（診断コマンド）を定義
- **`{file}` プレースホルダ:** コマンド文字列内の `{file}` を対象ファイルパスに置換
- **診断出力:** 全マッチングジョブの診断を `[job_name]` プレフィックス付きで結合、40行上限
- **設定ファイル保護:** `pre-linter-guard.sh` の `PROTECTED_PATTERNS` に `post-tool-lint.json` を追加

## Consequences

### Positive

- ツール追加時は JSON にジョブを1つ追加するだけで完了（スクリプト追加不要）
- 個別スクリプト間のロジック重複を排除
- `settings.json` の hooks 配列がシンプルになる（2エントリ → 1エントリに統合）
- `jq` のみで完結し外部依存が少ない

### Negative

- `eval` を使用してコマンドを実行する（設定ファイルは `pre-linter-guard.sh` で保護済み）
- JSON 設定のパースに `jq` が必須（devcontainer に既にインストール済み）
- glob マッチングに `set -f`（noglob）制御が必要

### Alternatives Considered

- **個別スクリプト方式の継続:** ツール追加のたびにスクリプトとテストが増殖するため不採用
- **lefthook への統合:** git hook イベント向けであり agent イベントとアーキテクチャ不一致のため不採用
- **YAML 設定 + yq:** `yq` 依存が増えるため、`jq` のみで完結する JSON を選択

## Status

Superseded by ADR-0032

## Date

2026-03-19
