# ADR-0034: bwrap 失敗の真因は seccomp であり AppArmor ではない

## Context

ADR-0001 において、Docker コンテナ内で bwrap が `No permissions to create new namespace` エラーで失敗する原因を **Ubuntu 24.04 の `kernel.apparmor_restrict_unprivileged_userns=1`**（AppArmor による unprivileged user namespace 制限）と分析した。この分析に基づき、`apparmor=unconfined` は AppArmor の全保護を失うとして回避し、公式 devcontainer パターン（iptables ベース）を採用した。

その後、bwrap サンドボックスへの再移行を検討する中で、段階的な検証を行い、真の原因を特定した。

### 環境構成

```
Windows
  └─ WSL2 (Ubuntu) ← docker-ce を直接インストール
       └─ Docker デーモン (docker-ce)
            └─ Dev Container (docker-outside-of-docker feature でホストソケットをマウント)
                 └─ bwrap (Claude Code sandbox) ← ここで EPERM
```

※ Docker Desktop は使用していない。WSL2 ディストロに docker-ce を直接インストールし、devcontainer の `docker-outside-of-docker` feature でホスト Docker ソケットを参照する構成。

### 検証結果

| 設定 | bwrap | `/proc/self/status` の Seccomp |
|------|-------|-------------------------------|
| 設定なし（Docker デフォルト） | fail (EPERM) | `Seccomp: 2`（filter mode） |
| `apparmor=unconfined` のみ | fail (EPERM) | `Seccomp: 2` |
| `seccomp=unconfined` のみ | pass | `Seccomp: 0`（disabled） |
| `apparmor=unconfined` + `seccomp=unconfined` | pass | `Seccomp: 0` |

`apparmor=unconfined` を外しても bwrap は動作し、`seccomp=unconfined` を外すと失敗する。**原因は Docker のデフォルト seccomp プロファイルであり、AppArmor ではない。**

### なぜ誤診が起きたか

- bwrap のエラーメッセージ `No permissions to create new namespace, likely because the kernel does not allow non-privileged user namespaces` は汎用的であり、AppArmor と seccomp のどちらが原因かを区別できない
- Ubuntu 24.04 の `kernel.apparmor_restrict_unprivileged_userns=1` は実在する機能であり、原因として妥当に見える
- Claude AI（claude.ai）に原因分析を依頼した際も AppArmor が原因と回答した。一般的な知識として AppArmor が第一候補に挙がりやすい
- 実際には Docker のデフォルト seccomp プロファイルが `clone`/`unshare` syscall の `CLONE_NEWUSER` フラグをフィルタリングしており、これが bwrap の `unshare(CLONE_NEWUSER)` を `EPERM` で拒否していた

### 教訓

- 仮説は段階的に検証すべき。複数の security_opt を同時に適用すると、どちらが効いたか分からない
- エラーメッセージの示唆する原因と実際の原因は異なることがある。`/proc/self/status` の `Seccomp` フィールドのような客観的指標で裏取りすることが重要

## Decision

bwrap サンドボックスを Docker コンテナ内で動作させるには、`compose.yml` に **`security_opt: - seccomp=unconfined` のみ** を設定する。`apparmor=unconfined` は不要であり、追加しない。

```yaml
services:
  workspace:
    security_opt:
      - seccomp=unconfined
```

## Consequences

### Positive

- AppArmor の保護（mount 制限、ptrace 制限、/proc アクセス制限等）がそのまま維持される
- ADR-0001 で懸念された「AppArmor 無効化というブラックボックス」を回避できる
- bwrap のフルサンドボックスが有効になり、`sandbox: true` が機能する
- seccomp 無効化の影響範囲は syscall フィルタリングに限定され、AppArmor 無効化より狭い

### Negative

- seccomp フィルタリングの無効化により、コンテナ内プロセスが全 syscall を呼び出し可能になる（bwrap 自体がサンドボックスを提供するため、実質的リスクは限定的）
- この検証結果は WSL2 + docker-ce + docker-outside-of-docker の構成で確認したもの。他の構成（Linux ネイティブ等）では AppArmor も追加のブロッカーとなる可能性がある

### Alternatives Considered

- **`apparmor=unconfined` + `seccomp=unconfined` の両方**: 動作するが AppArmor の保護を不必要に失う
- **カスタム seccomp プロファイル**: `CLONE_NEWUSER` のみ許可する精密なプロファイルを作成可能だが、開発環境のため保守コストに見合わない
- **`--privileged`**: 全制限を解除。過剰であり採用しない

## Status

Superseded by ADR-0043

## Date

2026-03-19
