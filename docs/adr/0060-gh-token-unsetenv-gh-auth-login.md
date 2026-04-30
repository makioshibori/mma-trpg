# ADR-0060: GH_TOKEN 環境変数を除去し gh auth login で認証する

## Context

ADR-0004 で GH_TOKEN を環境変数注入方式に切り替えたが、bwrap sandbox 内で以下の漏洩経路が残っていた:

- `/proc/self/environ` からの読み取り（mount namespace では隔離不可）
- `echo $GH_TOKEN` 等のシェル展開
- `awk ENVIRON` 等のプログラム的アクセス

permissions.deny で 8 エントリを使ってブロックしていたが、bwrap 内の任意プログラムからは原理的にアクセス可能だった。ADR-0043 Phase 2 で「credential helper 方式への移行」と「/proc/self/environ のカーネルレベルブロック」が検討課題として残されていた。

## Decision

GH_TOKEN 環境変数を `gh auth login --with-token` で永続化し、bwrap `--unsetenv` で環境変数を完全除去する。

- post-create.sh で `gh auth login --with-token` を実行（gh CLI の公式 API）
- bwrap-common.sh で `--unsetenv GH_TOKEN --unsetenv GITHUB_TOKEN` を追加
- `.config/gh` を `HOME_HIDDEN_DIRS` から除外（gh CLI がファイル認証で使用するため）
- git push/pull は既存の gh credential helper 設定により gh CLI 経由で認証
- permissions.deny: GH_TOKEN echo/printf 8 エントリ削除、`.config/gh/*` 読み取り防御 2 エントリ追加

/proc/self/environ のカーネルレベルブロックについて: WSL2 + docker-ce 環境で検討した全手法（bwrap bind mount on procfs, seccomp BPF path filtering, hidepid, AppArmor, LD_PRELOAD, FUSE）は実現不可能。GH_TOKEN を環境変数から除去することで間接的に解決する。

## Consequences

### Positive

- `/proc/self/environ` から GH_TOKEN が完全消失
- シェル展開（`echo $GH_TOKEN`）による漏洩経路が消失
- permissions.deny が 8 エントリ削減（net -6: 8 削除、2 追加）

### Negative

- `.config/gh` は bwrap 内から読み書き可能。permissions.deny の `Read(*/.config/gh/*)` と `Bash(*/.config/gh/*)` で Claude Code ツール層ではブロック
- post-create.sh 実行時に GH_TOKEN が必要（devcontainer build 時の制約は現状と同じ）

### Alternatives Considered

- Unix socket credential proxy（bwrap 外デーモンがトークンをメモリ保持、socket 経由で動的供給）: ディスク上の平文を排除できるが、socket アクセスで同等のリスク。実装複雑度に対して改善幅が限定的。将来オプションとして保持
- GitHub MCP server（bwrap 外 HTTP サーバーで GitHub API 操作）: gh CLI を MCP ツールで置き換える大改造。git push/pull の credential 問題が未解決。単独では完結しない
- /proc/self/environ カーネルレベルブロック: seccomp BPF はパス引数のフィルタ不可、hidepid は自プロセスに無効、AppArmor は WSL2 docker-ce で使用不可。現環境では実現不可能

## Status

Accepted — extends ADR-0043, supersedes ADR-0004

## Date

2026-03-24
