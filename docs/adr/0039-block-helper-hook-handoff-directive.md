# ADR-0039: block() ヘルパーに hook-handoff skill 呼び出し指示を埋め込む

## Context

hook-handoff skill (ADR-0038) は hook ブロック発生時に人間へハンドオフするプロトコルだが、実際にはClaudeがskillを無視して迂回行動（ファイルに書き出して実行など）を取ってしまう問題があった。

根本原因は progressive disclosure にある。skill の本文は明示的に `/hook-handoff` が呼ばれるまでコンテキストに載らない。CLAUDE.md や rules/ にも hook ブロック時の行動指示がないため、Claude はデフォルトの問題解決行動（代替手段を探す）に従ってしまう。

CLAUDE.md にルールを追加する方法も考えられるが、常時コンテキストを消費する割に発動頻度が低い。

## Decision

`block()` ヘルパー関数（`.claude/hooks/hook-utils.ts`）の出力に `/hook-handoff` skill の呼び出し指示を追加する。

```typescript
export function block(message: string): never {
  console.error(message);
  console.error(
    ">>> STOP: Do not attempt workarounds. Use /hook-handoff to hand off this task to the human. <<<",
  );
  process.exit(2);
}
```

ブロック発生の瞬間に Claude が直接目にする hook 出力に指示を埋め込むことで、最もタイムリーかつコンテキスト効率の良い方法で行動を誘導する。

## Consequences

### Positive

- ブロック発生時に Claude が即座に `/hook-handoff` を認識できる
- CLAUDE.md へのルール追加が不要でコンテキスト消費がゼロ
- すべての `block()` 呼び出し箇所に自動的に適用される

### Negative

- hook 出力を読まないケース（極端にコンテキストが圧縮された場合など）では効果がない
- 指示文が英語のため、日本語環境での認識率がわずかに下がる可能性がある

### Alternatives Considered

- **CLAUDE.md にルール追加**: 確実だがコンテキストを常時消費する。発動頻度が低いルールには過剰
- **rules/ にルールファイル追加**: CLAUDE.md と同様の問題。さらに @参照の追加も必要
- **hook スクリプト個別に指示追加**: `block()` に集約する方が DRY

## Status

Accepted

## Date

2026-03-19
