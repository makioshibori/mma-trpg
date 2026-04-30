# ADR-0015: YAML/TOML の Linter / Formatter 導入

## Context

既存の lint/format 体制は JSON (Biome), Markdown (markdownlint), Shell (shfmt/shellcheck) をカバーしているが、
YAML と TOML にはプロジェクトレベルの品質ゲートがなかった。
VSCode 拡張 `even-better-toml` によるエディタ上の TOML サポートはあるものの、
lefthook (pre-commit) や CI では検証されず、フォーマット崩れや構文エラーが素通りする状態だった。

pip 依存を避けテンプレートリポジトリとしての汎用性を保つため、npm で完結する構成を採用する。

## Decision

### TOML: `@taplo/cli`

- TOML の de facto ツールキット。format + lint 両対応
- npm パッケージとして pnpm devDependency で管理 (biome, markdownlint-cli2 と同パターン)
- VSCode 拡張 `even-better-toml` が内部で taplo を使用しており、設定ファイル (`taplo.toml`) を共有可能
- `taplo.toml` で indent_string, reorder_keys, trailing_newline を設定

### YAML: `prettier`

- YAML formatting を built-in でサポート（プラグイン不要）
- mlflow が同様に prettier で YAML をフォーマットしている実績あり
- Biome (JSON/JSONC) との競合は `.prettierignore` で回避
- `.prettierignore` で YAML 以外のファイル（JSON, Markdown, Shell 等）を除外し、
  各ツールの管轄を明確に分離

### VSCode 拡張

- `redhat.vscode-yaml`: YAML のスキーマ検証・補完・GitHub Actions workflow スキーマ自動認識
- `esbenp.prettier-vscode`: YAML の `editor.defaultFormatter` として設定（CLI と統一）

### 統合ポイント

- **lefthook**: `taplo fmt` と `prettier --write` を stage_fixed で追加（biome, shfmt と同パターン）
- **CI**: `taplo fmt --check` と `prettier --check` ステップを追加
- **.editorconfig**: `*.toml` と `*.{yml,yaml}` に indent_size = 2 を追加

## Consequences

### Positive

- YAML/TOML のフォーマット崩れや構文エラーがコミット時・CI で自動検出される
- formatter は stage_fixed で自動修正・再ステージされ、開発者の手間が少ない
- npm で完結し、Python や apt の追加依存なし
- エディタ (VSCode) と CLI で同一ツール・同一設定を使用するため、フォーマット差異が発生しない

### Negative

- prettier の対象を YAML に絞るため `.prettierignore` の管理が必要
- 将来 Biome が YAML をサポートした場合、prettier との移行判断が必要になる

### Alternatives Considered

- **yamllint (Python)**: Airflow が採用しているが、pip 依存が増える
- **Biome 単体**: YAML/TOML は未サポート (2026-03 時点)
- **prettier で JSON も統一**: 既に Biome が JSON/JSONC を管轄しており、ツール競合を避けるため不採用

## Status

Superseded by ADR-0017 (YAML部分のみ。TOML部分は引き続き有効)

## Date

2026-03-18
