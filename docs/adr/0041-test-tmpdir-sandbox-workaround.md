# ADR-0041: TMPDIR sandbox 不整合の修正

## Context

Claude Code sandbox が `TMPDIR=/tmp/claude` を設定するが、実際の書き込み許可パスは `/tmp/claude-$UID/`（例: `/tmp/claude-1000/`）。この不整合により `make`, `bunx`, `tsc` 等の一時ファイル作成が失敗する。

sandbox 自身が `CLAUDE_CODE_TMPDIR` 環境変数で正しいパスを提供していることが判明。これを使えば書き込みテストやフォールバック候補探索は不要。

### 前回のアプローチ（廃止）

`mkdir -p && [ -w ]` による多重フォールバック戦略を使用していたが、sandbox のブロックはランタイムレベルで発生するため、シェルレベルの書き込みテストでは検出できなかった。

## Decision

`CLAUDE_CODE_TMPDIR` 環境変数を使って TMPDIR を修正する。3 層で適用:

### Layer 0: symlink（Dockerfile — 最も根本的）

Dockerfile で sandbox 起動前に symlink を作成:

```dockerfile
RUN mkdir -p /tmp/claude-1000 && ln -s /tmp/claude-1000 /tmp/claude
```

sandbox が `TMPDIR=/tmp/claude` を設定しても、カーネルが symlink を解決し `/tmp/claude-1000/` に書き込みが到達する。sandbox は解決後のパスを検査するため許可される。全プログラム（bash, bun, python, make 等）に対して透過的に機能し、環境変数の書き換え不要。

### Layer 1: 環境変数（Dockerfile — 補助）

`scripts/fix-tmpdir.sh` を 2 箇所から source:

- `/etc/profile.d/` — login shell（ターミナル）
- `ENV BASH_ENV=` — 非インタラクティブ bash（Claude Code Bash ツール、lefthook 等）

symlink で大半のケースはカバーされるが、`TMPDIR` の値自体を参照するプログラムへの備え。

### Layer 2: TypeScript ユーティリティ

`.claude/hooks/hook-utils.ts` に `getWritableTmpdir()` を追加。`process.env.CLAUDE_CODE_TMPDIR || os.tmpdir()` を返す。Bun ランタイムは bash ではないため `BASH_ENV` が効かず、TypeScript レベルでの修正が必要。

### Layer 3: hook での適用

`post-tool-lint.ts` で lefthook 実行時に `safeEnv` 経由で修正後の TMPDIR を渡す。

### 選択理由

- **書き込みテスト不要**: sandbox 自身が正しいパスを提供するため
- **sandbox 外で安全**: `CLAUDE_CODE_TMPDIR` 未設定時は何もしない
- **シンプル**: フォールバック候補探索が不要

### 却下した代替案

- **sandbox 内での symlink 作成**: sandbox が `/tmp/` への書き込みを禁止しているため実行時には作成不可。Dockerfile でビルド時に作成することで解決
- **`/etc/bash.bashrc` への追記**: `[ -z "$PS1" ] && return` により非インタラクティブシェルでは実行されない

## Consequences

### Positive

- sandbox 内で `bunx`, `tsc`, `make` 等が正常に一時ファイルを作成できる
- テストも sandbox 内で安定して動作する
- sandbox 外の環境に影響を与えない

### Negative

- `CLAUDE_CODE_TMPDIR` は未ドキュメントの環境変数であり、将来変更される可能性がある

### Risks

- sandbox が `CLAUDE_CODE_TMPDIR` の提供を停止した場合、Layer 1-3 は no-op となり、元の不整合に戻る

## Status

Superseded by ADR-0043

## Date

2026-03-20
