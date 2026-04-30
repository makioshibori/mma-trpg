# ADR-0022: Hook パターン設定を hook-patterns.json に統合

## Context

hookのパターン定義が3ファイルに散在し、形式もバラバラだった:

| 変数名 | ファイル | 形式 | 用途 |
|--------|---------|------|------|
| `WRITE_PATTERNS` | hook-utils.sh | regex文字列 | Bash書き込みコマンド検出 |
| `SENSITIVE_FILE_PATTERNS` | pre-safety-gate.sh | bash配列(glob) | Edit/Write対象ファイルブロック |
| `SENSITIVE_FILE_NAMES` | pre-safety-gate.sh | bash配列(部分文字列) | Bashコマンド内ファイル名検出 |
| `destructive_patterns` | pre-safety-gate.sh | bash配列(regex) | 破壊的コマンドブロック |
| `PROTECTED_PATTERNS` | pre-linter-guard.sh | bash配列(部分文字列) | linter設定ファイル保護 |

問題点:

1. `SENSITIVE_FILE_PATTERNS` と `SENSITIVE_FILE_NAMES` が同じファイル群を別形式で二重管理していた
2. パターン追加にスクリプトロジック部分の編集が必要（データとロジックが混在）
3. セキュリティレビュー時に複数ファイルを横断して確認が必要だった

## Decision

全パターンを `hook-patterns.json` に集約し、hookスクリプトは薄いconfig-drivenランナーとする。

**JSON構造:**

- `safety_gate.sensitive_files` — Edit/Write/Bash共通の機密ファイルリスト（単一リストで重複解消）
- `safety_gate.destructive_commands` — 破壊的コマンドのregexパターン
- `linter_guard.files` — linter設定+hookスクリプト自身の保護対象リスト
- `write_detection.pattern` — Bash書き込みコマンド検出regex
- `write_detection.whitelist_commands` — ホワイトリストregex（git commit/tag）

**重複排除の仕組み:**
`sensitive_files` 単一リストから、ツール種別に応じてマッチング戦略を切り替える:

- Edit/Write → glob マッチ（全エントリ）
- Bash → 部分文字列マッチ（`*` を含むglobエントリはスキップ）

**自己保護:**
`hook-patterns.json` 自身と全hookスクリプトを `linter_guard.files` に含め、ガード迂回を多層防御する。

**設計判断:**

- `post-tool-lint.json` は分離を維持（ブロックパターンと実行コマンド定義は別の関心事）
- JSON schema validation は導入しない（jqで読めれば十分、YAGNI）
- パターンデータに対する `eval` は禁止（`grep -P`, `case`, `[[ == ]]` にのみ渡す）

## Consequences

### Positive

- パターン追加・削除がJSON編集のみで完結（スクリプトロジックに触れない）
- `git diff` で全ブロック対象の変更が一目瞭然
- `SENSITIVE_FILE_PATTERNS` / `SENSITIVE_FILE_NAMES` の二重管理が解消
- hookスクリプト自身が保護対象に含まれ、ガード迂回の多層防御が実現

### Negative

- hookスクリプト起動時にjqによるJSON解析のオーバーヘッドが追加（実測では無視できるレベル）
- jqがインストールされていない環境では動作しない（devcontainerでは常時利用可能）

### Alternatives Considered

- **TOML/YAML形式**: bash標準でパーサーがなく、追加依存が必要。jqはすでに広く利用されている
- **各スクリプトにパターンをハードコードしたまま維持**: 重複管理の問題が解消されない
- **パターンをbashスクリプト（.sh）として分離**: データとロジックの境界が曖昧になり、eval経由の実行リスクがある

## Status

Superseded by ADR-0033

## Date

2026-03-19
