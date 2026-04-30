# ADR-0012: エージェント定義の汎用化（TypeScript依存の除去）

## Context

`.claude/agents/` 配下のエージェント定義ファイルは外部リポジトリからコピーしたもので、TypeScript/React/Next.js/Node.js に強く依存した記述になっていた。本リポジトリは特定言語に限定されないワークスペースであり、どのプロジェクトでも再利用可能なエージェント定義が望ましい。

## Decision

エージェント定義を2つのグループに分けて対応する。

**グループA: 完全汎用化（5ファイル）**
architect, doc-updater, planner, refactor-cleaner, tdd-guide については、TypeScript/React/Next.js/Node.js 固有の記述を言語非依存の表現に書き換える。具体的なツール名はプロジェクトに応じた汎用表現に置き換え、コード例は擬似コードまたは複数言語の例示に変更する。

**グループB: ノート追記（4ファイル）**
build-error-resolver, code-reviewer, security-reviewer, e2e-runner については、具体的なコード例やツール固有のパターンが実用上の価値を持つため、内容はそのまま維持する。代わりに先頭に「例は TypeScript を使用しているが、同じ原則は他の言語にも適用される」旨のノートを追加する。

**ルールファイルの移動**
`.claude/rules/typescript/agents.md` を `.claude/rules/agents.md` に移動し、"TypeScript Agent Delegations" から "Development Agent Delegations" に改名する。

## Consequences

### Positive

- エージェント定義が言語・フレームワークに依存しなくなり、他プロジェクトでも再利用可能になる
- グループBの具体例を維持することで、実用的な指示の具体性を失わずに済む
- ルールファイルが `typescript/` ディレクトリに分離されなくなり、構造が簡潔になる

### Negative

- グループAの汎用化により一部の指示が抽象的になり、特定言語プロジェクトでは具体性が不足する可能性がある
- グループBは依然として TypeScript 寄りの例が残っており、完全な言語中立ではない

### Alternatives Considered

- **全ファイルを完全汎用化**: 具体的なコード例やツール固有パターンの価値が失われ、エージェントの実用性が低下するため不採用
- **変更せず TypeScript 専用のまま維持**: 他プロジェクトでの再利用性が低いため不採用
- **言語別にエージェント定義を分岐**: メンテナンスコストが高く、共通部分の重複が発生するため不採用

## Status

Deprecated — 対象agentの一部（e2e-runner, doc-updater）が削除され、残存agentについてはこのADRの方針に沿って汎用化済みのため役割を終えた。

## Date

2026-03-17
