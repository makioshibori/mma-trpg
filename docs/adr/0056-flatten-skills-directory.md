# ADR-0056: スキルディレクトリのフラット化

## Context

ADR-0053 でスキルをフェーズ別サブディレクトリ（`explore/`, `design/`, `impl/`, `guard/`, `meta/`）に再編成した。しかし Claude Code のスキル発見は `.claude/skills/<name>/SKILL.md`（1階層）のみを走査し、`.claude/skills/<phase>/<name>/SKILL.md`（2階層）は認識しない。結果として全21スキルが `/skill-name` で呼び出せなくなっていた。

また、フェーズ分類はディレクトリ構造に依存せずとも、各スキルの `description` フィールドの書き方（precision/recall 調整）で十分に機能する。ディレクトリ構造は人間向けの整理には有用だが、Claude Code の発見メカニズムと衝突する以上、維持する価値がない。

## Decision

スキルディレクトリをフラット構造 `.claude/skills/<name>/` に戻す。フェーズ分類の概念は廃止する。

- ADR-0053 で導入した description の precision/recall 調整（相互排他節、フォールバック明示、トリガー精度）はそのまま維持する
- ディレクトリ構造によるフェーズ分類は廃止する

## Consequences

### Positive

- 全スキルが `/skill-name` で呼び出し可能になる
- スキル発見が Claude Code の仕様と一致する
- フラット構造は agent の探索コストが最も低い

### Negative

- ディレクトリ名によるフェーズの視覚的分類が失われる

### Alternatives Considered

- **frontmatter にカスタム `phase:` フィールドを追加**: Claude Code の frontmatter スキーマが未知フィールドで warning を出す可能性があり、動作保証がない
- **シンボリックリンクで両方の構造を維持**: 複雑さが増し、agent にとってリンク解決が余計な認知負荷になる
- **README.md のテーブルでフェーズ分類を維持**: ディレクトリ名に含まれない分類情報は context に無視される可能性が高い

## Status

Accepted

## Date

2026-03-23
