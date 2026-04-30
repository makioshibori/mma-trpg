# ADR-0046: hook コマンドの tsx 呼び出しに pnpm exec を追加

## Context

ADR-0045 で Bun から pnpm + Node.js に移行した際、lefthook.yml・CI・package.json 等は正しく `pnpm exec` に移行されたが、`.claude/settings.json` の hook コマンド 3 箇所で `tsx` が直接呼び出しのまま残っていた。

pnpm は `node_modules/.bin` をグローバル PATH に追加しない設計のため、Claude Code が hook を通常のシェルとして実行すると `tsx: command not found` でクラッシュし、PreToolUse/PostToolUse hook error が発生していた。

なお、hook スクリプトの shebang `#!/usr/bin/env tsx` は、`pnpm exec tsx <script>` で呼び出す場合は tsx がスクリプトをモジュールとして読み込むため無視される。直接実行（`./hooks/pre-safety-gate.ts`）する使い方はしていないため実害はなく、変更不要と判断した。

## Decision

`.claude/settings.json` の hook コマンド 3 箇所を `tsx` → `pnpm exec tsx` に変更する。

- `tsx .claude/hooks/pre-safety-gate.ts` → `pnpm exec tsx .claude/hooks/pre-safety-gate.ts`
- `tsx .claude/hooks/pre-linter-guard.ts` → `pnpm exec tsx .claude/hooks/pre-linter-guard.ts`
- `tsx .claude/hooks/post-tool-lint.ts` → `pnpm exec tsx .claude/hooks/post-tool-lint.ts`

## Consequences

### Positive

- hook が正常に動作し、PreToolUse/PostToolUse エラーが解消される
- pnpm の依存管理ポリシーと整合する

### Negative

- なし

### Alternatives Considered

- **tsx をグローバルインストールする**: pnpm の厳格な依存管理の設計意図に反する
- **tsx を廃止し `node` で直接実行する**: Node.js v23.6.0+ は `.ts` を直接実行可能だが、enum 等の TypeScript 固有構文に制約がある。現状 tsx で問題なく動作しており、変更の必要性がない
- **shebang を `#!/usr/bin/env -S pnpm exec tsx` に変更する**: 直接実行しない限り影響がなく、不要な変更

## Status

Accepted (ADR-0045 の補遺)

## Date

2026-03-21
