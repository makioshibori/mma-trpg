# ADR-0051: 英語と CJK における文体装飾（bold, emoji, ALL CAPS）の使い分け

## Context

`docs/rules/common/output-style.md` の formatting ルールを見直す中で、各装飾手法が英語圏のライティング慣習として妥当かどうかを分析した。bold lead-in（リスト項目先頭の太字）を過度に制限していたことが判明し、ルールを修正した。合わせて emoji と ALL CAPS についても根拠を整理した。

## Decision

### Bold lead-in（リスト項目先頭の太字）

- 英語: 推奨。Google developer docs style guide, Microsoft Writing Style Guide, APA Style (Level 4 heading), plainlanguage.gov で scannability 向上の手法として確立されている
- CJK（日本語・中国語）: 禁止。漢字は文字密度が高く bold を入れると可読性が下がる。CJK 書体は bold weight の設計・サポートが弱く、太字にすると不自然な見た目になる。代替として code span, quotes, whitespace を使う
- 文中の装飾的な bold（`This is a **critical** change`）は英語でも非推奨

### Emoji

- 英語のテクニカルドキュメント・ビジネス文書では不適切。Slack/Discord 等のカジュアルなコミュニケーションでのみ許容される
- AI が多用するのは「親しみやすさ」の演出であり、英語の文章作法に基づくものではない
- 現行の禁止ルールは妥当

### ALL CAPS

- 見出し・ラベル用途（`WARNING`, `NOTE`, `TODO`, ファイル名 `README.md` 等）は RFC/man page の伝統で広く使われ、妥当
- 文中での強調（`DO NOT call this function`）は「叫び（shouting）」と見なされ、Google/Microsoft/AP Style guide で非推奨
- AI は `IMPORTANT`, `NEVER`, `ALWAYS` を ALL CAPS で乱発しがちだが、これは良い英語文体ではない
- 現行の「word choice で urgency を表現する」ルールは妥当

## Consequences

### Positive

- 英語圏の確立されたスタイルガイドに基づく判断根拠が明文化された
- bold lead-in を英語で活用できるようになり、リストの scannability が向上する
- CJK 特有の書体事情を考慮したルールにより、日本語・中国語の可読性が保たれる

### Negative

- 言語によってルールが分岐するため、多言語出力時に注意が必要になる

### Alternatives Considered

- bold を全言語で一律禁止: 英語圏で確立された手法を不必要に制限してしまう
- bold を全言語で一律許可: CJK の可読性を損なう

## Status

Accepted

## Date

2026-03-23
