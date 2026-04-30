# ADR-0052: agents/skills ファイルのスタイル整合性適用

## Context

ADR-0051 で確立した文体装飾ルール（bold, emoji, ALL CAPS）および `docs/rules/common/output-style.md` の会話トーン規則を `.claude/agents/` と `.claude/skills/` に適用した。これらのファイルは Claude Code 固有であり共通ルールへの抽出は不要だが、スタイルの一貫性は必要。

レビューで検出された問題:

- 6 agent + 1 skill ファイルに "Remember:" 型の締めくくり要約行（output-style の「繰り返し禁止」違反）
- `network-debug` スキルに CJK テキストの bold 使用（ADR-0051 違反）
- `build-error-resolver`, `tdd-guide` に ALL CAPS による強調（output-style 違反）
- `code-reviewer`, `tdd-guide` に外部リポジトリ由来の "v1.8" バージョンマーカー残存
- YAML frontmatter のクォートスタイル不統一（`.prettierrc.json` の `singleQuote: true` と不一致）
- `cloud-infrastructure-security.md` が YAML frontmatter ではなく Markdown テーブル形式
- 7 スキルファイルに未サポートの `origin: ECC` 属性（lint 警告の原因）

## Decision

以下の修正を適用する:

1. "Remember:" 締めくくり行と直前の `---` 区切り線を削除（6 agent + 1 skill）
2. CJK テキストの bold を除去（`network-debug/SKILL.md`）
3. ALL CAPS 強調を標準ケーシングに修正（`build-error-resolver.md`, `tdd-guide.md`）
4. "v1.8" バージョンマーカーを削除（`code-reviewer.md`, `tdd-guide.md`）
5. YAML frontmatter のクォートをシングルクォートに統一
6. `cloud-infrastructure-security.md` を YAML frontmatter 形式に変換
7. 未サポートの `origin: ECC` 属性を 7 スキルファイルから削除

`--` と `—`（em dash）の混在はスタイル選択であり強制根拠がないため修正しない。

## Consequences

### Positive

- agents/skills ファイルが `output-style.md` と ADR-0051 に準拠し、ルール体系全体で一貫性が確保された
- スキルファイルの lint 警告（`origin` 属性）が解消された
- YAML frontmatter が `.prettierrc.json` と整合するようになった

### Negative

- 既存の agents/skills を参照している外部ドキュメントやツールが、削除されたセクション見出し（"v1.8 ..."）を参照している場合にリンク切れが生じる可能性がある（実際には外部参照なし）

### Alternatives Considered

- `--` と `—` も統一する: 英語としてどちらも有効であり、強制する根拠がないため見送り
- `origin: ECC` を残してドキュメント化する: スキル frontmatter のサポート属性に含まれておらず lint 警告の原因になるため、削除を選択
- P3 項目（emoji 除去、cross-reference 追加）も同時実施: スコープを限定し今回は見送り

## Status

Accepted

## Date

2026-03-23
