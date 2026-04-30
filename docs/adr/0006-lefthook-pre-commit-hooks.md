# ADR-0006: lefthook による pre-commit フックでの品質ゲート導入

## Context

現在のプロジェクトでは Claude Code の PostToolUse フックで shfmt/shellcheck/bats を実行しているが、
これはエディタ操作時のみ動作し、git commit タイミングでの品質ゲートがない。
フォーマット崩れや lint エラーのあるコードがコミットされるリスクがあった。

lefthook (v2.1.4) が pnpm の devDependencies として既にインストールされており、
YAML ベースの宣言的な設定で Git フックを管理できるため、pre-commit フックの基盤として採用を検討した。

## Decision

lefthook を使い、pre-commit フックで以下の 5 ジョブを並列実行する:

| ジョブ        | ツール            | 対象              | 動作                       |
| ------------- | ----------------- | ----------------- | -------------------------- |
| shfmt         | shfmt             | `*.sh`, `*.bash`  | `--write` + stage_fixed    |
| shellcheck    | shellcheck        | `*.sh`, `*.bash`  | チェックのみ (失敗時abort) |
| markdownlint  | markdownlint-cli2 | `*.md`            | `--fix` + stage_fixed      |
| biome         | biome             | `*.json`, `*.jsonc` | `check --write` + stage_fixed |
| bats          | bats              | `*.sh`, `*.bash`, `*.bats` | 全テスト実行     |

Node.js 製ツール (biome, markdownlint-cli2) は `pnpm exec` 経由で実行する。
これは lefthook の `env.PATH` でテンプレート変数 (`{root}`) が展開されないため、
`node_modules/.bin/` を PATH に動的追加できないことへの対応である。

devcontainer 再構築時にもフックが有効になるよう `post-create.sh` に
`pnpm install -D` と `pnpm exec lefthook install` を追加した。

## Consequences

### Positive

- git commit 時に自動で lint/format/test が走り、品質の低いコードがコミットされることを防止できる
- formatter 系は `stage_fixed: true` で自動修正・再ステージされ、開発者の手間が少ない
- `parallel: true` による並列実行で、フック実行時間を短縮 (約 0.2 秒)
- lefthook-local.yml で個人設定のオーバーライドが可能 (`.gitignore` に追加済み)

### Negative

- pnpm exec 経由のため、npm/yarn プロジェクトへの移植時は調整が必要
- Node.js 製ツールのバージョンは package.json の devDependencies で管理する必要がある
- CI 環境では lefthook install が別途必要 (ただし CI は通常独自の lint ステップを持つ)

### Alternatives Considered

- **husky**: npm エコシステムで広く使われるが、設定がスクリプトファイルベースで宣言的でない
- **pre-commit (Python)**: 多言語対応だが、Python ランタイムへの依存が増える
- **直接 `.git/hooks/pre-commit` を手書き**: メンテナンス性が低く、チーム共有が難しい
- **env.PATH に `{root}/node_modules/.bin` を追加**: lefthook の env ではテンプレート変数が未対応のため不可
- **node_modules/.bin/ パス直指定**: 動作するが、pnpm exec の方がツール解決が堅牢

## Status

Accepted

## Date

2026-03-14
