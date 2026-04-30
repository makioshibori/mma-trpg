# ADR-0037: sandbox による .claude/skills/ 書き込み保護の受容

## Context

Claude Code の sandbox は `.claude/skills/` ディレクトリへの書き込みを内部的にブロックしている。この制約は settings.json の `sandbox.filesystem` には記載されておらず、`write.denyWithinAllow` としてランタイムに自動付加される。

調査の結果、以下が判明した:

- settings.json の `sandbox.filesystem.allowWrite: ["."]` で作業ディレクトリへの書き込みは許可されている
- しかし Claude Code は内部的に `.claude/skills/`、`.claude/settings.json`、`.env` などを `denyWithinAllow` に追加し、sandbox 内からの書き込みを拒否する
- この `denyWithinAllow` はユーザー設定でオーバーライドする手段が公式ドキュメントに存在しない
- `mkdir` を含むあらゆるファイルシステム操作がブロックされる

スキルはエージェントの行動を規定する命令セットであり、エージェント自身がスキルを改変できると自己改変のリスクがある。この保護は妥当である。

## Decision

sandbox による `.claude/skills/` への書き込み制限を妥当な制約として受容する。スキルの作成・編集が必要な場合は、人間が以下のいずれかで対応する:

1. sandbox を一時的に解除してからスキル編集タスクを実行する
2. Claude が出力したスキル内容を人間が手動でファイルに書き込む（hook-handoff パターン）

## Consequences

### Positive

- エージェントによるスキル自己改変を防止できる
- スキル変更には必ず人間の介在が必要となり、意図しない行動変更を防げる
- hook や permissions.deny と同様の多層防御の一部として機能する

### Negative

- スキル作成ワークフローに手動ステップが発生する
- sandbox 解除の手順をユーザーが把握しておく必要がある
- skill-creator スキルの init_skill.py スクリプトも sandbox 内では実行できない

### Alternatives Considered

- sandbox.filesystem.allowWrite に .claude/skills を明示追加: 公式ドキュメントに `denyWithinAllow` のオーバーライド手段が記載されておらず、効果が不明
- sandbox を常時無効化: セキュリティ上の他の保護も失われるため不適切

## Status

Accepted

## Date

2026-03-19
