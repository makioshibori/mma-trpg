# ADR-0025: redhat.vscode-yaml の採用と設定方針

## Context

YAML ファイルのスキーマベースのバリデーション・自動補完・ホバードキュメントを提供する VSCode 拡張として `redhat.vscode-yaml` を導入した。しかし以下の懸念がある:

- やや重量級の拡張であり、採用の妥当性を検討した
- 内蔵フォーマッターが Prettier（`esbenp.prettier-vscode`）と競合する
- Red Hat 系拡張のテレメトリがデフォルトで有効になっている

軽量な代替（YAML by fnando 等）も検討したが、スキーマベースの補完・バリデーションを提供できる代替拡張は事実上存在しない。CLI ツール（yamllint, check-jsonschema, actionlint）でバリデーションのみ代替する案もあるが、エディタ上でのリアルタイム補完・バリデーションは開発体験として重要と判断した。

## Decision

`redhat.vscode-yaml` を採用し、devcontainer.json の settings で以下を設定する:

- **`yaml.format.enable: false`** — 内蔵フォーマッターを無効化し、Prettier との競合を防止する
- **`redhat.telemetry.enabled: false`** — Red Hat 系拡張全体のテレメトリを無効化する
- **`[yaml].editor.defaultFormatter`** は `esbenp.prettier-vscode` を維持する（ADR-0016 で決定済み）

## Consequences

### Positive

- docker-compose.yml、GitHub Actions ワークフロー、Kubernetes マニフェスト等でスキーマベースの補完・バリデーションが利用可能
- フォーマットは Prettier に一元化され、競合が発生しない
- テレメトリが送信されない

### Negative

- 拡張自体のリソース消費はやや大きい（Language Server が常駐）
- Red Hat テレメトリ設定は同拡張だけでなく Red Hat 系拡張全体に影響する（現時点では他に Red Hat 系拡張はないため問題なし）

### Alternatives Considered

- **YAML by fnando**: 軽量だがスキーマベースの機能がない
- **yamllint + check-jsonschema（CLI）**: CI 向きだがエディタ上のリアルタイム補完は得られない
- **actionlint**: GitHub Actions 専用で汎用性がない
- **拡張を使わない**: スキーマ補完・バリデーションを諦めることになり開発体験が低下する

## Status

Accepted

## Date

2026-03-19
