# ADR-0047: tsconfig.json を Node.js ESM ランタイムに準拠

## Context

ADR-0030 で Bun 推奨設定に合わせた tsconfig.json は、ADR-0045 の pnpm + Node.js 移行後もそのまま残っていた。`module: "Preserve"` と `moduleResolution: "bundler"` はバンドラ経由の実行を前提とした設定であり、実際のランタイム（tsx による Node.js ESM 直接実行）と乖離していた。

## Decision

以下の変更を適用する:

| 変更 | 旧値 | 新値 | 理由 |
|------|------|------|------|
| `module` | `"Preserve"` | `"NodeNext"` | Node.js ESM のモジュール解決ルールに準拠 |
| `moduleResolution` | `"bundler"` | `"NodeNext"` | 同上 |
| `erasableSyntaxOnly` | `true` | 削除 | `node --experimental-strip-types` 向けのフラグ。tsx 経由実行では不要 |

### 変更しないもの

- **`allowImportingTsExtensions`**: `NodeNext` + `noEmit` の組み合わせでも `.ts` 拡張子インポートには引き続き必要（TypeScript 5.9 で検証済み）
- **vitest.config.ts**: 現状で問題なし
- **package.json**: 変更不要

## Consequences

### Positive

- tsconfig がランタイム実態（Node.js + tsx）と一致し、型チェックの前提条件が正確になった
- Node.js の ESM 仕様に厳密に従うため、import パスの誤りをビルド時に検出できる

### Negative

- `"bundler"` より `"NodeNext"` の方が import パスの制約が厳しい（ただし既存コードは全て通過済み）

### Alternatives Considered

- **バンドラの導入**: 配布物がなく tsx で十分なため不採用
- **`node --experimental-strip-types` への移行**: tsx を置き換える利点が現時点では薄い。`erasableSyntaxOnly` の削除により将来の選択肢は残る

## Status

Accepted — Supersedes ADR-0030 の tsconfig 設定部分

## Date

2026-03-21
