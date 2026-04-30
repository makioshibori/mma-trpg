# ADR-0029: 複合コマンドの許可疲れ解消のための glue ユーティリティ追加

## Context

Claude Code はシェル演算子（`&&`, `||`, `;`）を含む複合コマンドをサブコマンドに分割し、各サブコマンドを個別に allow/deny パターンと照合する。そのため `git diff --staged && echo "---" && git diff` のようなコマンドでは、`echo` が allow リストに存在しないために全体がブロックされ、許可パネルが表示される。

この「許可疲れ」は以下の問題を引き起こしていた:

- 頻繁な許可パネル表示による作業フロー中断
- 読み取り専用の安全なコマンドに対する不必要な確認
- 複合コマンドが事実上使えない状態

また、既存の allow パターンで使われていた `:*` 構文（例: `Bash(ls:*)`）は deprecated であり、`*`（スペース区切り）への移行が必要だった。

## Decision

2つの変更を行う:

### 1. deprecated `:*` 構文の移行（settings.local.json）

既存の 16 パターンすべてを `Bash(cmd:*)` → `Bash(cmd *)` に統一する。

### 2. 読み取り専用 glue ユーティリティの allow 追加

**settings.local.json（ローカル環境向け）** に以下のカテゴリのパターンを追加:

- 出力/フォーマット: `echo`, `printf`, `cat`
- パス操作: `basename`, `dirname`, `realpath`, `readlink`
- ファイルメタデータ: `file`, `stat`, `test`, `[`
- コマンド情報: `type`, `which`, `command`
- システム情報: `date`, `whoami`, `id`, `pwd`, `uname`, `hostname`, `nproc`, `free`, `uptime`
- シェルビルトイン: `true`, `false`, `seq`, `expr`
- devcontainer CLI: `eza`, `fd`, `bat`, `delta`, `duf`

**settings.json（プロジェクトレベル）** には最小限のパターンのみ追加:

- `echo *`, `cat *`, `true`, `false`

### セキュリティモデル

deny ルールは常に allow より優先されるため、以下の既存 deny パターンが引き続き有効:

- `Bash(echo $GH_TOKEN*)` — トークン漏洩防止
- `Bash(printf *$GH_TOKEN*)` — トークン漏洩防止
- `Bash(*cat */proc/self/environ*)` — 環境変数ファイル読み取り防止
- pre-safety-gate hook — 機密ファイルパターンの検出

## Consequences

### Positive

- `git diff && echo "---" && git log` のような複合コマンドが許可パネルなしで実行可能
- 作業フローの中断が大幅に減少
- deprecated 構文が排除され、将来の互換性リスクが解消

### Negative

- allow リストが増加し、設定ファイルの可読性がやや低下
- `cat` の allow により理論上は任意ファイルが読める（ただし hook と deny パターンで防御済み）

### Alternatives Considered

- **ワイルドカードで一括許可（`Bash(*)`）**: セキュリティリスクが高すぎるため不採用
- **glue コマンドを使わず複合コマンドを避ける**: ユーザー体験の大幅な劣化を招くため不採用
- **settings.json にすべての glue を追加**: devcontainer CLI（`eza`, `fd` 等）はローカル環境依存のため、プロジェクトレベルでは最小限に留めた

## Status

Accepted

## Date

2026-03-19
