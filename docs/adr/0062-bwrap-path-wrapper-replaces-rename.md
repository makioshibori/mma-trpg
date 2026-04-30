# ADR-0062: bwrap ラッパーをリネーム方式から PATH 優先度方式に移行

## Context

ADR-0055 では Claude Code プロセス全体を bwrap でラップするため、`~/.local/bin/claude` を `~/.local/bin/.claude-real` にリネームし、wrapper script を元の場所に配置する方式を採用した。

この方式には以下の課題がある:

- `.claude-real` という隠しファイルへのリネームが直感的でなく、他のプログラマーに紹介しにくい
- Claude Code の自動更新が `~/.local/bin/claude` を上書きすると wrapper が消失する
- リカバリ手順が手動（`mv` + `install`）で煩雑

## Decision

リネーム方式を廃止し、PATH 優先度による wrapper 差し込みに移行する。

`~/.claude-sandbox/bin/` ディレクトリを作成し、PATH の先頭に配置する。これは `~/.cargo/bin`（Rust）、`~/.pyenv/shims`（pyenv）と同じツール固有ディレクトリのパターン。

```
~/.claude-sandbox/bin/claude          ← wrapper (bwrap 経由で実体を起動)
~/.claude-sandbox/bin/bwrap-common.sh ← mount definitions
~/.local/bin/claude                   ← 実体 (そのまま、リネームしない)
```

### ディレクトリ選定で検討した代替案

- `~/bin/` — 汎用すぎて他の wrapper と混在するリスク
- `/usr/local/bin/` — Ubuntu では `~/.local/bin` より PATH 優先度が低い。sudo も必要
- `~/.local/share/<app>/bin/` — XDG 仕様上 `~/.local/share/` はデータファイル用で実行ファイルに不適切

### PATH の設定

- `/etc/profile.d/99-claude-sandbox.sh` で bash/sh セッションに PATH prepend
- fish shell は `config.fish` で `fish_add_path --prepend` を使用
- `post-create.sh` のスクリプト内 PATH にも追加

### 再帰防止ガード

wrapper に `readlink -f` ベースの自己参照チェックを追加。wrapper と実体が同一パスに解決される場合はエラーで停止する。

## Consequences

### Positive

- 自動更新耐性: Claude Code が `~/.local/bin/claude` の symlink を更新しても wrapper は無影響
- 直感性: PATH 優先度は Unix の標準的な知識で理解できる
- 紹介しやすさ: `~/.cargo/bin` と同じパターンで説明可能
- 手動リカバリ不要: 自動更新後の再設定が不要

### Negative

- shell profile での PATH 設定が必要（bash: `/etc/profile.d/`, fish: `config.fish`）
- PATH が正しく設定されていない環境では wrapper が迂回される可能性

## Status

Accepted — supersedes ADR-0055 implementation details (rename strategy)

ADR-0055 のアーキテクチャ判断（プロセス全体の bwrap ラッピング、permissions.deny 削減）は引き続き有効。本 ADR はラッパーの配置方法のみを変更する。

## Date

2026-03-25
