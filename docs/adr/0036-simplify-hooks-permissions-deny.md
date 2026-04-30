# ADR-0036: bwrap sandbox導入に伴うhook・permissions.deny簡素化

## Context

ADR-0034でbwrap+seccompベースのsandboxを導入し、OSレベルでファイルシステム制御（denyRead/denyWrite）とネットワーク制御（allowedDomains）が効くようになった。これにより、pretooluse hookの多重防御が3層（sandbox > permissions.deny > hooks）となり、以下の冗長性が生じていた:

1. **hook内のevasion detection**（シェル変数展開シミュレーション、ファイル名フラグメント難読化検出）はsandboxがパス単位で書き込みを制御するため不要
2. **permissions.deny**はパス変体（`Bash(cmd ...)` + `Bash(*/cmd ...)`）の網羅的列挙と`/proc/environ`読み取りの個別コマンド列挙で100ルールに肥大化
3. **pre-linter-guard.ts**がSafetyGateConfigに依存し、temp scriptチェックをpre-safety-gate.tsと重複して実行

メンテナンスコストを下げつつ、セキュリティレベルを実質的に維持する簡素化が必要だった。

## Decision

### Part A: Hookの簡素化

以下を削除:

- `expandShellVariables()` — sandbox がパス単位で書き込みを制御するため不要
- `getFileFragments()` / `checkEvasionPatterns()` — 難読化検出専用、sandbox で代替
- `safety-gate-patterns.json` の `write_detection` / `evasion_detection` セクション
- `pre-linter-guard.ts` の `SafetyGateConfig` 依存とtemp scriptチェック（pre-safety-gate.tsと重複）

`checkBashFileTargets` は書き込みパターン判定とgit whitelistをハードコード定数化し、3引数に簡素化。

以下は維持:

- `checkBashSafety`（破壊的コマンド検出）— sandbox は `/workspace` への書き込みを許可しており `rm -rf` 等は防げない
- `checkTempScriptExec` / `checkTempScriptWrite`（safety-gate内のみ）— `/tmp/claude-1000/` は sandbox 書き込み許可
- linter guard のファイル名マッチ — `biome.json` 等は `permissions.deny` にない

### Part B: permissions.denyの簡素化（100 → 60ルール）

- `/proc/environ`: 18ルール → 4ルール（`Bash(*/proc/*/environ*)` で全コマンド×全PIDをカバー、`*awk*` で mawk/nawk もカバー）
- コード実行コマンド: パス変体を `*cmd` パターンで統合（python 8→2, node 8→4, perl 6→2, ruby 2→1, dash 4→1, fish 4→1）
- Sensitive file reads: ワイルドカードパターンで重複を統合

## Consequences

### Positive

- hook-utils.ts: 278行 → 155行（-123行）、3関数削除
- pre-linter-guard.ts: 72行 → 40行（-32行）、SafetyGateConfig依存を完全除去
- permissions.deny: 100ルール → 60ルール（-40ルール）
- テストコード: -500行以上の削減
- メンテナンス対象のパターン・設定が大幅に減少

### Negative

- シェル変数展開による難読化攻撃に対するhookレベルの防御がなくなる（sandboxで代替）
- permissions.denyのワイルドカード統合により、意図しないコマンドが誤ってブロックされる可能性がわずかにある（例: `*dash*-c*` がファイル名に "dash" を含むケース）

### Alternatives Considered

- **全hook削除**: sandboxのみに依存する案。しかし `/workspace` 内の破壊的操作やlinter config変更はsandboxでは防げないため却下
- **permissions.denyのみ簡素化**: hook側の冗長コードが残るため不十分
- **段階的削除**: 今回採用。evasion detectionを先に削除し、hookの基本機能は維持

## Status

Superseded by ADR-0043

## Date

2026-03-19
