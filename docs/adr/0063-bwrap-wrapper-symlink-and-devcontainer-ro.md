# ADR-0063: bwrap ラッパーを symlink 化し .devcontainer を read-only 保護

## Context

ADR-0062 でラッパーの配置方式をリネームから PATH 優先度に移行した。しかし以下の課題が残っていた:

- `install`（コピー）のため、`bwrap-common.sh` や `claude-wrapper.sh` を編集するたびに再コピーまたは container rebuild が必要
- `.devcontainer/` ディレクトリが sandbox 内で writable のため、Claude がソースファイルを書き換えると次回起動時に sandbox 外で改変コードが実行される（sandbox escape vector）
- PATH 設定が `/etc/profile.d/`、`config.fish`、`post-create.sh` の3箇所に分散

## Decision

### 1. install → symlink

`post-create.sh` でのラッパー配置を `install`（コピー）から `ln -sf`（シンボリックリンク）に変更する。

```
~/.claude-sandbox/bin/claude          → /workspace/.devcontainer/sandbox/claude-wrapper.sh
~/.claude-sandbox/bin/bwrap-common.sh → /workspace/.devcontainer/sandbox/bwrap-common.sh
```

ソースファイルの編集が即座に反映され、rebuild 不要になる。

### 2. .devcontainer/ を --ro-bind で保護

symlink 化により、sandbox 内から `/workspace/.devcontainer/sandbox/` が writable だと sandbox escape が可能になる。これを防ぐため、`bwrap-common.sh` に `.devcontainer/` の read-only bind を追加:

```bash
--ro-bind "$WORKSPACE/.devcontainer" "$WORKSPACE/.devcontainer"
```

`.claude/` の保護と同じパターン。sandbox 外で実行されるファイル（`post-create.sh`、`compose.yml`、wrapper ソース）の改変を防ぐ。

### 3. PATH 設定を remoteEnv に一元化

`devcontainer.json` の `remoteEnv` で PATH を設定する。devcontainer spec の実行順序により、lifecycle commands を含む全シェルセッションに適用される。

以下を廃止:

- `/etc/profile.d/99-claude-sandbox.sh`（`sudo tee` も不要に）
- `config.fish` の `fish_add_path --prepend`
- `post-create.sh` 冒頭の `export PATH=...`

## Consequences

### Positive

- 開発中の wrapper 変更が即座に反映（rebuild 不要）
- `.devcontainer/` が sandbox 内から改変不可能
- PATH 設定が `devcontainer.json` の1箇所に集約

### Negative

- symlink のため、`/workspace` がマウントされていない環境では wrapper が壊れる（devcontainer 前提なので問題なし）

## Status

Accepted — supersedes ADR-0062 implementation details (install strategy, PATH configuration)

ADR-0062 の判断（PATH 優先度方式、ディレクトリ選定、再帰防止ガード）は引き続き有効。

## Date

2026-03-26
