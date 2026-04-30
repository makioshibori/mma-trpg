# ADR-0020: pre-linter-guard で git commit/tag をホワイトリストする

## Context

`pre-linter-guard.sh` は Claude Code の PreToolUse hook として、linter/formatter 設定ファイルへの書き込みを防止する。内部では `hook-utils.sh` の `check_bash_file_targets()` が、コマンド文字列に書き込みパターン（`>`、`>>`、`tee`、`cp` 等）と保護対象ファイル名の両方が含まれるかを検査している。

しかし `git commit` コマンドで以下の誤検知が多発していた：

- `Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>` の `>` が書き込みパターン `>\s*` にマッチ
- コミットメッセージが `.prettierrc` や `lefthook.yml` に言及するとファイル名チェックもマッチ
- 結果としてファイルを一切変更しない `git commit` がブロックされる

`git commit` と `git tag` は working tree のファイルに書き込まず、`.git/` 内のオブジェクトのみを操作するため、これらを許可しても保護対象ファイルへのセキュリティリスクは発生しない。

## Decision

`check_bash_file_targets()` の先頭で `git commit` および `git tag` コマンドを早期リターン（return 0）する。

```bash
if echo "$cmd" | grep -qP '^\s*git\s+(commit|tag)\b'; then
    return 0
fi
```

- `^\s*git\s+(commit|tag)\b` により、コマンド先頭の `git commit` / `git tag` のみをマッチ
- `\b`（単語境界）で `git committed` 等の誤マッチを防止
- `git checkout`、`git restore`、`git reset` 等の working tree を変更し得るコマンドは引き続きチェック対象

## Consequences

### Positive

- git commit 時のコミットメッセージ内容による誤ブロックが解消される
- Co-Authored-By トレーラーの `>` による誤検知が発生しなくなる
- 保護対象ファイルに言及するコミットメッセージを自由に書ける

### Negative

- ~~git commit/tag は書き込みパターン検査を完全にスキップするため、将来的に git のサブコマンドで想定外の動作が追加された場合に検知できない~~ → コマンドチェーン演算子チェックにより緩和済み（下記 Revision 参照）

## Revision (2026-03-20)

ホワイトリストを厳密化。`git commit`/`git tag` であっても、コマンドチェーン演算子（`;&|`、バッククォート、`$()`）を含む場合はホワイトリストを適用せず、通常のファイルターゲット検査にフォールバックする。

```typescript
const CHAIN_OP = /[;&|`]|\$\(/;
if (GIT_MSG.test(cmd) && !CHAIN_OP.test(cmd)) return null;
```

これにより `git commit && cat .env` や `git tag v1; rm -rf /` のようなチェーン攻撃を防止する。

### Alternatives Considered

- **WRITE_PATTERNS から `>\s*` を除外**: 他のコマンドでのリダイレクト検出が無効になるため不採用
- **コミットメッセージ部分のみを除外してからパターン検査**: パース処理が複雑になり、エッジケースが増えるため不採用
- **`git commit` のメッセージ引数を取り除いてからチェック**: `-m` 以外にもヒアドキュメントやファイル指定があり網羅が困難なため不採用

## Status

Accepted

## Date

2026-03-19
