# ADR-0055: bwrap プロセスラッパー化と permissions.deny 削減

## Context

ADR-0043 で Claude Code の組み込み sandbox を廃止し、bubblewrap + nftables による自前サンドボックスを導入した。Phase 1（Tier 1）では `CLAUDE_CODE_SHELL` 環境変数を通じて Bash コマンドのみを bwrap でラップした。

この方式には構造的な制約がある:

```
claude (host namespace)
├─ Read/Edit/Write → 直接ファイルアクセス（bwrap 非経由）
├─ Glob/Grep → 直接ファイルアクセス（bwrap 非経由）
└─ Bash → CLAUDE_CODE_SHELL → bwrap namespace
```

Read/Edit/Write/Glob/Grep は Claude Code 組み込みツールであり、`CLAUDE_CODE_SHELL` を経由しない。そのため機密ファイル（`.env`, `*.pem`, SSH 鍵等）の保護は `permissions.deny` の 130 エントリに依存していた。

### Tier 2 で判明した問題

Tier 2 で `pre-safety-gate.ts` hook を退役させる際、bwrap が Bash コマンド経由の機密ファイル**読み取り**をブロックしないことが判明。書き込み保護（read-only bind mount）は提供するが、ファイルの内容は読み取り可能なままだった。

これを解決するため、bwrap-exec.sh に機密ファイル隠蔽を追加した:

- `--tmpfs` でディレクトリ単位の不可視化（`.ssh/`, `.config/gh/`）
- 空ファイルへの `--ro-bind` で個別ファイルの不可視化
- `find -maxdepth 5` による動的スキャン

しかし、この隠蔽は Bash コマンドにのみ有効で、Read/Edit/Write ツールからは引き続き `permissions.deny` でしか保護できなかった。

## Decision

`CLAUDE_CODE_SHELL`（Bash のみラップ）から **Claude Code プロセス全体の bwrap ラッピング**に移行する。

### アーキテクチャ変更

```
Before: claude (host) → Read/Edit/Write (permissions.deny のみ)
                      → Bash → CLAUDE_CODE_SHELL → bwrap

After:  bwrap → claude → Read/Edit/Write (bwrap namespace 内)
                       → Bash (namespace を継承)
```

### 実装

- `bwrap-common.sh`: 共通のマウント定義・機密ファイル隠蔽ロジック（`claude-wrapper.sh` とテストから source）
- `claude-wrapper.sh`: `bwrap-common.sh` を source し、bwrap 内で Claude Code を起動するラッパー
- `post-create.sh`: Claude Code インストール後に `claude` → `.claude-real` にリネームし、ラッパーを配置
- `.claude-real` が消えた場合はエラーメッセージで手動復旧を案内（自動修復は行わない）
- `--unshare-pid` は使用しない（Claude Code が MCP サーバー・subagent 等の子プロセスを管理するため）

### CLAUDE_CODE_SHELL の廃止

プロセス全体が bwrap 内で動作するため `CLAUDE_CODE_SHELL` は不要。Bash コマンドは namespace を自動的に継承する。settings.json から `env.CLAUDE_CODE_SHELL` を削除。

### permissions.deny の削減（130 → 60 エントリ）

bwrap の mount namespace 内では機密ファイルが全ツールから不可視化されるため、以下の permissions.deny エントリを削除:

- Read 系 14 エントリ（`.env`, `*.pem`, `*.key` 等。`/proc/*/environ` は復活）
- Edit/Write 系 50 エントリ（全ファイル保護パターン）
- `Bash(*sh -c*)` を復活（bwrap では防御不能なシェル起動パターン）
- `/proc/*/environ` 系 3 エントリを復活（環境変数はマウント隔離の対象外）

残存する permissions.deny（約 60 エントリ）:

- Bash 環境変数検査（`env`, `printenv`, `echo $GH_TOKEN` 等）
- Bash コード実行（`eval`, `python -c`, `node -e` 等）
- Bash 破壊的操作（`rm -rf`, `git push --force` 等）
- Bash ネットワーク送信（`curl` with credentials 等）

これらは bwrap の mount namespace では防御できない（ランタイム動作・ネットワーク操作のため）。

### pre-safety-gate.ts hook の退役

bwrap の機密ファイル隠蔽により冗長化したため削除。hooks はワークフロー自動化（lint/format）のみに限定。

## Consequences

### Positive

- 全ツール（Read/Edit/Write/Bash/Glob/Grep）が統一的にサンドボックス化
- permissions.deny を 130 → 60 エントリに半減（保守コスト削減）
- `CLAUDE_CODE_SHELL` の廃止でアーキテクチャが単純化
- カーネルレベル強制で迂回不可能

### Negative

- Claude Code 自動更新時にラッパーが上書きされるリスク（エラーメッセージで手動復旧を案内）
- MCP サーバープロセスも namespace 内で起動される（通常は問題なし）

### Risks

- Claude Code が内部的に `CLAUDE_CODE_SHELL` を前提とする機能を追加した場合、互換性問題が発生する可能性
- nested bwrap（将来的に Claude Code が独自の sandbox を再導入した場合）の動作は未検証

### 既知の制約

- **TOCTOU**: 機密ファイルの隠蔽は bwrap 起動時の `find` スキャンに基づく。セッション中に新規作成された `.env` 等は隠蔽対象外
- **`/proc/self/environ`**: 環境変数は mount namespace では隔離できない。`permissions.deny` で補完
- **`find -maxdepth 5`**: depth 6 以上の機密ファイルはスキャン対象外

## Status

Accepted — extends ADR-0043

## Date

2026-03-23
