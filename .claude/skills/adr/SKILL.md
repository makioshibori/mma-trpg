---
name: adr
description: Create or manage Architecture Decision Records (ADR). Use when recording a design decision, technology selection, or architectural trade-off. 設計判断や技術選定の記録が必要なときに使用する。
argument-hint: '[topic]'
---

# ADR 作成・管理

[template.md](template.md) のテンプレートに従い、ADRを作成・管理する。

## ルール

- 保存先: `docs/adr/NNNN-kebab-case-title.md`
- 連番 (`NNNN`) は `docs/adr/` 内の既存ADRファイルから次番号を自動判定する
- 日本語で記述する
- テンプレートの構造をそのまま使い、独自セクションは追加しない
- 過去の ADR の本文は書き換えない（Status のみ変更可）。ADR はエージェントと人間が決定の context を引き継ぐための記録であり、過去の決定を上書きすると情報が失われる

## Status

ADR の Status は以下の値を使用する:

| Status                 | 意味                             |
| ---------------------- | -------------------------------- |
| Proposed               | 提案中、未決定                   |
| Accepted               | 承認・採用                       |
| Rejected               | 検討の結果、不採用               |
| Deprecated             | 以前は有効だったが、現在は非推奨 |
| Superseded by ADR-NNNN | 後続の ADR で置き換えられた      |

## ワークフロー

### 新規作成

1. ユーザーにトピックと背景を確認する（$ARGUMENTS で渡された場合はそれを使う）
2. テンプレートに沿ってADRを作成する
3. 新 ADR が既存 ADR を supersede する場合、該当する旧 ADR の Status を `Superseded by ADR-NNNN` に更新する（本文は変更しない）
4. ファイルを保存する

## example

@.claude/skills/adr/example.md
