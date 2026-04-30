# ADR-0057: テストファイルを実装と同じディレクトリに配置する

## Context

本リポジトリではテストファイルの配置に2つのパターンが混在している。

1. **同居型**: `.devcontainer/sandbox/verify-sandbox.bats` が実装スクリプト (`bwrap-common.sh`, `claude-wrapper.sh`) と同じディレクトリに配置
2. **分離型**: `tests/hooks/*.test.ts` が実装 (`.claude/hooks/*.ts`) とは別ディレクトリに配置

agentic coding 環境では、AI agent がコンテキストウィンドウと探索回数の制約の中でコードを理解・修正する。テストと実装が離れていると、agent は実装を見つけた後に対応するテストを別途探索する必要があり、余計な Glob/Grep ステップとコンテキスト消費が発生する。

## Decision

テストファイルは実装ファイルと同じディレクトリに配置する（co-location）を標準方針とする。

命名規則:

- TypeScript: `<name>.test.ts` (vitest の検出パターンに準拠)
- Bash: `<name>.bats` (BATS の慣例に準拠)

## Consequences

### Positive

- agent が実装を見つけた時点でテストも手元にあり、探索ステップが不要になる
- 実装とテストのマッピング規約（`src/foo.ts` → `tests/foo.test.ts`）への依存がなくなる
- 実装とテストの変更が同じディレクトリ内で原子的に完結する
- 新規コンポーネント追加時、テストの置き場所に迷わない

### Negative

- `package.json` の `test` / `lint` スクリプトのパス指定を変更する必要がある（glob パターンに移行）
- `.claude/hooks/` に `.test.ts` ファイルが増えるため、Claude Code が hook として誤認しないか確認が必要
- ディレクトリ内のファイル数が増える（ただし本リポジトリの規模では問題にならない）

### Alternatives Considered

- **分離型を標準にする**: CI/テスト実行設定がシンプルだが、agent の探索コストが増え、マッピング規約の維持が必要
- **ケースバイケース（基準なし）**: 判断コストが毎回発生し、一貫性が失われる

## Status

Accepted

## Date

2026-03-23
