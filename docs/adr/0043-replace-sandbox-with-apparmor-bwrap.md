# ADR-0043: Claude Code sandbox を廃止し AppArmor + bubblewrap で自前管理する

## Context

Claude Code の組み込み sandbox（bubblewrap ベース）は `TMPDIR=/tmp/claude` を設定するが、実際の書き込み許可パスは `/tmp/claude-$UID/`（例: `/tmp/claude-1000/`）。この不整合により `make`, `bunx`, `tsc` 等の一時ファイル作成が失敗する（[#29329](https://github.com/anthropics/claude-code/issues/29329)）。

ADR-0041 で symlink + `CLAUDE_CODE_TMPDIR` 環境変数による多層ワークアラウンドを導入したが、以下の構造的限界がある:

1. **TMPDIR を無視するツール**: `bunx` は TMPDIR/BUN_TMPDIR を尊重しない（[oven-sh/bun#24695](https://github.com/oven-sh/bun/issues/24695)、"not planned" でクローズ済み）
2. **`/tmp` をハードコードするツール**: symlink も環境変数も効かない。sandbox が `/tmp` への直接書き込みをブロックするため対応不可
3. **スケーラビリティ**: 数百のツール・ライブラリを使う中で、同種の不整合に遭遇する確率は高く、ワークアラウンドは「モグラ叩き」になる

sandbox を廃止する場合の防御層の選択肢:

| 手段 | Claude が改変可能か | 柔軟性 | 実績 |
|------|-------------------|--------|------|
| Claude Code sandbox | 不可 | パス一覧ベース、TMPDIR 不整合 | 1年未満 |
| permissions.deny | 不可 | glob パターン一覧、既に肥大化 | 1年未満 |
| hooks | **可能** | 自由だが迂回可能 | — |
| **AppArmor** | **不可（root 必要）** | プロファイルベース（パス glob, capability, network） | 20年以上、Ubuntu 標準 |
| **bubblewrap** | **不可（設定は build 時）** | namespace ベースのプロセス隔離 | Flatpak 基盤、広く使用 |

## Decision

Claude Code の組み込み sandbox を無効化し、devcontainer の build 時に AppArmor プロファイル + bubblewrap を自前で構成する。

### 方針

- **AppArmor**: カーネルレベルの Mandatory Access Control。ファイルシステムアクセス、ネットワーク、capability をプロファイルで制御。Claude が改変不可能（root 権限必要）
- **bubblewrap**: namespace ベースのプロセス隔離。devcontainer build 時に設定。Claude が実行するコマンドをラップ可能
- **`/tmp` は普通に使える**: sandbox の TMPDIR 不整合問題が根本的に解消される
- **ホワイトリスト方式**: 「何を許可するか」を定義。permissions.deny の「何を禁止するか」の逆で、漏れが起きにくい

### hooks の役割変更

- **セキュリティ目的から撤退**: sandbox/AppArmor がカーネルレベルで担う
- **ワークフロー自動化に限定**: lint/format（post-tool-lint）等の開発支援のみ

### permissions.deny の位置づけ

- AppArmor で表現しにくい Claude Code 固有の制約（特定ツール呼び出しパターン等）にのみ使用
- 現在の肥大化したリストは AppArmor プロファイルに移行後、大幅に削減

### 影響を受ける既存 ADR

- **ADR-0034**: bwrap sandbox を Claude Code 経由で有効化する決定 → 本 ADR で置き換え
- **ADR-0036**: sandbox 前提で hooks/permissions.deny を簡素化 → AppArmor 前提で再設計
- **ADR-0040**: safety-gate を permissions.deny に移行 → AppArmor に移行可能な部分を再評価
- **ADR-0041**: TMPDIR ワークアラウンド → 不要になる

## Consequences

### Positive

- `/tmp` が普通に使え、TMPDIR 不整合によるツール互換性問題が根本解消される
- セキュリティポリシーを自分で定義・管理でき、特定ベンダーの実装バグに依存しない
- カーネルレベル強制のため、プロセスが何をしようと迂回不可能
- Linux コミュニティで 20 年以上確立された手法
- hooks を本来の役割（lint/format）に戻せる
- permissions.deny の肥大化を解消できる

### Negative

- AppArmor プロファイルの設計・テスト・保守コストが発生する
- devcontainer 固有の構成となり、他環境（ローカル Linux 等）では別途設定が必要
- Claude Code のアップデートで sandbox 関連の改善があっても恩恵を受けられない
- 初期構築の学習コスト（AppArmor プロファイル構文、bubblewrap オプション）

### Alternatives Considered

- **sandbox を使い続ける + ワークアラウンド**: ADR-0041 の路線。TMPDIR を無視するツールや `/tmp` をハードコードするツールに対応不可。モグラ叩きになる
- **sandbox 無効化 + hooks 強化**: hooks は Claude が改変可能なファイルベースのため、セキュリティ層として構造的に不適切
- **sandbox 無効化 + permissions.deny のみ**: 既に肥大化しており柔軟性に欠ける。Anthropic の 1 年未満の実装に依存
- **Anthropic に sandbox の TMPDIR 修正を要求して待つ**: 正しいが、修正時期が不明。自前管理で制御を取り戻す方が確実

## Implementation Notes

### AppArmor の制約

WSL2 + docker-ce 環境では AppArmor が Docker のセキュリティドライバとして利用不可（`docker info` で `apparmor` が表示されない）。このため AppArmor プロファイルによる制御は採用できない。

### Phase 1: bubblewrap + nftables の二層構成

AppArmor の代替として、以下の二層構成でカーネルレベルの防御を実現する:

| 層 | 防御対象 | 仕組み |
|---|---|---|
| **bubblewrap** | ファイルシステム隔離 | user namespace + bind mount |
| **nftables** | ネットワーク隔離 | netfilter |

### bubblewrap の防御対象

1. **hook 回避防止**: `.claude/settings.json`, `.claude/hooks/` を読み取り専用にバインド
2. **認証情報保護**: `.env.local` を読み取り専用にバインド（存在する場合）
3. **コンテナ破壊防止**: `/` 全体を `--ro-bind` で読み取り専用にし、`/workspace`, `/tmp`, `/home/vscode` のみ書き込み許可

### seccomp=unconfined の必要性

bubblewrap が `unshare(CLONE_NEWUSER)` で user namespace を作成するために `seccomp=unconfined` が必要（ADR-0034 で検証済み）。

### Phase 2 の展望

- Claude Code への自動統合（shellPath / シェルラッパー）
- `GH_TOKEN` の credential helper 方式への移行（`--unsetenv` 可能に）
- `/proc/self/environ` のカーネルレベルブロック
- permissions.deny の bwrap 移行分の削減
- hooks のセキュリティ目的コード撤退

## Status

Accepted — supersedes ADR-0034, ADR-0036, ADR-0040, ADR-0041

## Date

2026-03-20
