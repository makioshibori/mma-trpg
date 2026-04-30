# ADR-0001: devcontainer のサンドボックス戦略

## Context

Claude Code は Linux 上で bubblewrap (bwrap) を使いファイルシステムとネットワークを隔離するサンドボックスを提供する。本テンプレートの devcontainer (Ubuntu 24.04 ベース) 内で bwrap を実行すると、以下のエラーが発生した。

```
bwrap: No permissions to create new namespace, likely because the kernel does not allow non-privileged user namespaces.
```

Ubuntu 24.04 は `kernel.apparmor_restrict_unprivileged_userns=1` をデフォルトで設定しており、Docker のデフォルト AppArmor プロファイルがこの制限を継承するため、コンテナ内で bwrap が unprivileged user namespace を作成できない。

## Decision Drivers

- Claude Code のサンドボックスドキュメントは bwrap をホスト Linux/WSL2 向けに説明しており、Docker 内での使用は想定していない
- 公式 Claude Code devcontainer は bwrap を使わず、iptables/ipset によるファイアウォールとコンテナ隔離をサンドボックスとして使用する
- 個人開発テンプレートとして、セキュリティと保守性のバランスが必要

## Considered Options

### A: `security_opt: apparmor:unconfined`

Docker Compose で AppArmor を無効化し、bwrap の user namespace 作成を許可する。

- Good: bwrap のフルサンドボックスが有効になり、`autoAllowBashIfSandboxed` が機能する
- Good: 設定変更は compose.yml への2行追加のみ
- Bad: AppArmor の全保護 (mount 制限、ptrace 制限、/proc アクセス制限等) が無効化される
- Bad: 公式に想定されていない構成のため、アップデート時のバグリスクがある
- Bad: iptables というブラックボックスを避けるために、より理解が難しい AppArmor 無効化というブラックボックスを導入することになる

### B: `enableWeakerNestedSandbox`

Claude Code の設定で弱いサンドボックスモードを有効化する。

- Good: 公式にサポートされた Docker 向けフォールバック
- Good: 設定変更のみで対応可能
- Bad: サンドボックスが大幅に弱体化する。公式ドキュメントが「considerably weakens security」と警告
- Bad: `autoAllowBashIfSandboxed` との組み合わせでセキュリティリスクが高い

### C: 公式 devcontainer パターン (iptables + `--dangerously-skip-permissions`)

公式 Claude Code devcontainer と同様に、iptables/ipset でネットワーク制限を行い、コンテナ自体をサンドボックスとして使用する。

- Good: 公式がサポート・推奨するパターン
- Good: コンテナレベルの隔離で bwrap 不要
- Good: `--dangerously-skip-permissions` の名前に反し、コンテナが隔離を提供するため実質的なセキュリティは確保される
- Bad: `disableBypassPermissionsMode` や sandbox 設定の見直しが必要
- Bad: iptables/ipset/ファイアウォールスクリプトの追加が必要
- Bad: `NET_ADMIN` と `NET_RAW` capability の付与が必要

### D: ホストカーネル設定変更

WSL2 ホスト側で `kernel.unprivileged_userns_clone=1` を設定する。

- Good: コンテナ設定の変更不要
- Bad: WSL2 再起動で設定が失われる可能性
- Bad: テンプレートとしてポータブルでない (利用者のホスト設定に依存)

## Decision

**Option C: 公式 devcontainer パターンを採用する。**

iptables ベースのファイアウォールは新たな学習コストを伴うが、公式がサポートする構成に沿うことで保守性とアップデート追従性を確保できる。AppArmor 無効化 (Option A) は、iptables を避けるためにより理解が難しいブラックボックスを導入することになり、合理的でない。

## Consequences

- `.claude/settings.json` の `disableBypassPermissionsMode` と sandbox 関連設定の見直しが必要
- `.devcontainer/compose.yml` に `--cap-add=NET_ADMIN` と `--cap-add=NET_RAW` を追加
- 公式の `init-firewall.sh` を参考にファイアウォールスクリプトを導入
- 先に適用した `apparmor:unconfined` の設定を撤回する

## References

- [Claude Code Sandboxing](https://code.claude.com/docs/en/sandboxing)
- [Claude Code Development Containers](https://code.claude.com/docs/en/devcontainer)
- [公式 devcontainer 実装](https://github.com/anthropics/claude-code/tree/main/.devcontainer)
- [Ubuntu AppArmor User Namespace Restriction](https://discourse.ubuntu.com/t/understanding-apparmor-user-namespace-restriction/58007)

## Status

Superseded by ADR-0034

## Date

2026-03-13
