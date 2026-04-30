# ADR-0040: safety-gate パターンを permissions.deny へ移行

## Context

現在の PreToolUse safety-gate システムは3層構造（sandbox.filesystem / permissions.deny / hook）だが、hookが他2層と大量に重複しており、複雑な正規表現でメンテナンス不能になっている。さらに `temp_script_guard` が `/tmp` の正当利用を阻害し、Claude がワークスペースにランダムファイルを生成する問題を引き起こしている。

### 問題点

1. **重複**: `destructive_commands`（hook）と `permissions.deny` の Bash パターンが同じコマンドを二重にチェック
2. **重複**: `sensitive_files`（hook の `checkFileSafety`）と `sandbox.filesystem.denyWrite` が同じファイルを二重に保護
3. **過剰防御**: `temp_script_guard` が `/tmp` への正当な書き込みをブロックし、ワークスペース汚染を引き起こす
4. **複雑性**: JSON 設定ファイル + 正規表現パターンによる宣言的設定がメンテナンス困難

## Decision

`permissions.deny`（組み込み、ゼロオーバーヘッド）を主防御層とし、hook は `permissions.deny` では表現できない唯一のチェック（Bash の書き込みコマンド × 機密ファイルのクロスフィールド検出）のみに限定する。

### 移行先

- `checkBashSafety()` — 破壊的コマンド検出 → `permissions.deny` Bash パターン（既存 + SQL 追加）
- `checkFileSafety()` — 機密ファイル編集ブロック → `permissions.deny` Edit()/Write() パターン
- `checkTempScriptExec()` — /tmp スクリプト実行ブロック → **撤廃**（permissions.deny のインラインコード実行ブロック + sandbox で対応）
- `checkTempScriptWrite()` — /tmp スクリプト書き込みブロック → **撤廃**（同上）
- `checkBashFileTargets()` — Bash 書き込み × 機密ファイル → **hook に残す**（クロスフィールド検出は permissions.deny で表現不可）

### temp_script_guard 撤廃の根拠

- `permissions.deny` は既に `eval`, `python -c`, `node -e`, `bun -e`, `perl -e`, `ruby -e`, `dash -c`, `fish -c` をブロック済み
- sandbox 有効時は `$TMPDIR` (`/tmp/claude-1000/`) の書き込み制御で対応
- `/tmp` を自由に使えることで、ワークスペース汚染問題を解消

### 機密ファイルリストのキュレーション基準

ソース: gitleaks default rules, OWASP, GitHub gitignore templates

- 秘密鍵・証明書: `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`
- SSH鍵: `id_rsa`, `id_ed25519`, `id_ecdsa`, `id_dsa`（`*.pub` は公開鍵のため除外）
- 認証情報: `.env`, `credentials.json`, `secrets.yaml`, `secrets.yml`, `token.json`
- パッケージレジストリ認証: `.npmrc`, `.pypirc`, `.netrc`
- アクセス制御: `.htpasswd`, `authorized_keys`, `known_hosts`

## Consequences

### Positive

- hook のプロセス起動が Edit/Write/MultiEdit で不要になり、パフォーマンス向上
- `safety-gate-patterns.json` 廃止により設定の一元管理
- `/tmp` の正当利用が可能になり、ワークスペース汚染問題を解消
- hook コードが大幅に簡素化（1関数のみ）

### Negative

- `permissions.deny` のパターンリストが長くなる（可読性はコメントで対応）

### Risks

- `permissions.deny` の glob マッチが hook の正規表現より表現力が低い → 主要パターンは網羅済み、残りは `checkBashFileTargets` がカバー

## Status

Superseded by ADR-0043

## Date

2026-03-19
