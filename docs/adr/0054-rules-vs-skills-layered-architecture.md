# ADR-0054: Rules と Skills のレイヤードアーキテクチャ

## Context

Skills のフェーズ分類再編成（ADR-0053）の後、同様の構造を `docs/rules/common` にも適用すべきか検討した。調査の過程で、rules と skills の間に security チェックリスト等の重複が発見され、DRY 原則に基づく統合が検討された。

しかし、以下の構造的制約により、単純な DRY 適用は不適切と判断した：

1. **プラットフォーム非対称性**: Skills は Claude Code 固有。Codex・Cursor 等は rules しか参照できない
2. **ロード方式の違い**: Rules は常時ロード（ambient）、Skills はオンデマンド（progressive disclosure）
3. **スケーリング限界**: 50 を超える rule/skill のカバレッジを人間が手動監視するのは非現実的

## Decision

### レイヤードアーキテクチャの採用

```
┌─────────────────────────────────────────┐
│  docs/rules/        (全プラットフォーム) │  ← universal substrate（自己完結）
│  ├── common/                            │
│  └── typescript/                        │
├─────────────────────────────────────────┤
│  .claude/skills/    (Claude Code only)  │  ← platform optimization
│  .cursor/rules/     (Cursor only)       │     rules の上に乗る最適化レイヤー
│  codex/             (Codex only)        │
└─────────────────────────────────────────┘
```

### 判断基準

新しい知識を追加する際の判断ツリー：

- **Rules に書く**: すべての AI agent が常に守るべき原則・制約。プラットフォーム非依存。
- **Skills に書く**: 特定の作業時にオンデマンドでロードする詳細手順・パターン。プラットフォーム固有。
- **レイヤー間の重複は許容**: Rules が自己完結していれば、Skills が同じ内容をより詳細に持つのは正しい設計。Rules だけで 80% の品質、Skills で残り 20% を最適化する。

### 同一レイヤー内の重複は排除

レイヤー間の重複は意図的だが、同一レイヤー内（rules 間、または skills 間）の重複は従来通り排除する。本 ADR に伴い `system-boundary-validation.md` を `security.md` に統合した。

### フェーズ分類は rules に適用しない

Skills のフェーズ分類（ADR-0053）はオンデマンド選択の precision/recall 最適化が目的。Rules は常時ロードされるため選択問題が存在せず、フェーズ分類は不要。

### カバレッジ監視は AI 監査に委譲（将来）

rules/skills のカバレッジ・整合性・陳腐化の検出は、人間の手動管理ではなく meta-skill（rule-auditor / skill-auditor）に委譲する方針とする。これは本 ADR のスコープ外であり、別途設計・実装する。

## Consequences

### Positive

- Rules が自己完結するため、Claude Code 以外のプラットフォームでも十分な品質が得られる
- レイヤー間の重複を「設計上の意図」として明文化し、不要な DRY リファクタリングを防止
- 判断基準が明確になり、新しい知識の配置先で迷わない

### Negative

- security.md（rule）と security-review/SKILL.md（skill）のように、同じ領域の内容が2箇所に存在する状態が継続する。一方を更新した際に他方の更新を忘れるリスクがある（meta-skill による監査で軽減予定）

### Alternatives Considered

- **Rules を縮小し Skills に委譲**: Skills を持たないプラットフォームで情報不足になるため却下
- **Rules にフェーズ分類を導入**: 選択問題が存在しないため不要。ディレクトリ階層が深くなるデメリットのみ
- **カバレッジマトリクスを AGENTS.md に手動追加**: 50 rule/skill 程度が限界。AI 監査の方がスケーラブル

## Status

Accepted

## Date

2026-03-23
