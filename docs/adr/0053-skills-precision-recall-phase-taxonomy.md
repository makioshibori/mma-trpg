# ADR-0053: Skills を参照タイミング別に precision/recall フェーズで分類

## Context

`.claude/skills/` に21個のスキルがフラットに配置されていた。Claude Code のスキル選択は system prompt に表示される `name` と `description` のみで行われる（progressive disclosure）。開発フェーズごとに precision と recall の要求が異なるにもかかわらず、description の書き方に一貫した方針がなく、隣接スキル（api-design と backend-patterns 等）の境界も曖昧だった。

## Decision

5つのフェーズ別ディレクトリに再編成し、各フェーズの precision/recall 特性に合わせて description を調整する。

| ディレクトリ | フェーズ     | precision/recall | description 戦略                           |
| ------------ | ------------ | ---------------- | ------------------------------------------ |
| `explore/`   | 調査         | High Recall      | 広い語彙、複数シナリオ列挙                 |
| `design/`    | 設計         | Moderate         | 相互排他節で隣接スキルとの境界を明示       |
| `impl/`      | 実装         | High Precision   | ファイル拡張子・コマンド名など狭いトリガー |
| `guard/`     | レビュー     | High Recall      | catch-all 表現で漏れ防止                   |
| `meta/`      | ワークフロー | Event-driven     | 時間的・イベント的トリガー                 |

主な description 改訂パターン:

- **相互排他節**: `api-design` に "NOT for backend implementation"、`backend-arch` に "NOT when designing API contracts" を追加し、重複ロードを防止
- **フォールバック明示**: `coding-standards` に "Use only when no language-specific coding-standards skill applies"
- **トリガー精度**: impl スキルはファイル拡張子（`.ts/.tsx/.js`）やファイル名（`Dockerfiles`, `docker-compose.yml`）で狭く、explore/guard は "any code touching sensitive data" のように広く
- **日英バイリンガル化**: 日本語のみだった `adr`, `data-processing`, `network-debug` に英語キーワードを追加しマッチング面を拡大

リネーム（5件）: `backend-patterns` → `backend-arch`, `docker-patterns` → `docker`, `mcp-server-patterns` → `mcp-server`, `deployment-patterns` → `deployment`, `agent-harness-construction` → `agent-harness`

## Consequences

### Positive

- Claude Code が開発フェーズに応じて適切なスキルを選択しやすくなる
- 相互排他節により隣接スキルの重複ロードが減少し、context window の無駄遣いを防止
- ディレクトリ構造がスキルの役割を示すため、人間による手動編集時の判断も容易になる

### Negative

- ディレクトリ移動により、既存の skill invocation パス（`/skill-name`）が一時的に動作しない可能性がある（Claude Code が再スキャンすれば解消）
- `-patterns` 接尾辞を除去したスキル名は、内容が「パターン集」であることを名前から推測しにくくなる

### Alternatives Considered

- **ドメイン別分類**（frontend/backend/infra 等）: 開発フェーズとは直交する軸であり、precision/recall の調整には寄与しない
- **スキル統合**（api-design + backend-patterns 等）: 契約設計と実装アーキテクチャは目的が異なるため、相互排他節で分離する方が適切と判断
- **フラット構造のまま description のみ改訂**: ディレクトリ構造によるシグナルがないため、人間がスキルの役割を把握しにくい

## Status

Superseded by ADR-0056

## Date

2026-03-23
