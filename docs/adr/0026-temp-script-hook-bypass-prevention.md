# ADR-0026: /tmp スクリプト経由のhookガード迂回を防止

## Context

Claude Codeのhookガード（pre-safety-gate, pre-linter-guard）は、破壊的コマンドや保護ファイルへの書き込みをブロックする。しかし、以下の手順で迂回できる脆弱性が発見された:

1. `Write`ツールで `/tmp/script.sh` にスクリプトを書き込む
2. `Bash(bash /tmp/script.sh)` で実行する

hookはコマンド文字列のみをチェックするため、`bash /tmp/script.sh` は破壊的パターンにも保護ファイル名にもマッチしない。`dangerously-skip-permission` や自律ループ実行時に重大なセキュリティリスクとなる。

## Decision

2層防御を導入する:

- **Layer 1 (書き込みブロック)**: Write/Edit ツールで一時ディレクトリ (`/tmp`, `/var/tmp`, `/dev/shm`) へのスクリプトファイル書き込みをブロックする (`checkTempScriptWrite`)
- **Layer 2 (実行ブロック)**: Bash ツールで一時ディレクトリからのスクリプト実行をブロックする (`checkTempScriptExec`)

設定は `hook-patterns.json` の `temp_script_guard` セクションに集約し、対象ディレクトリ・スクリプト拡張子・実行パターンを宣言的に管理する。

両層が必要な理由:

- Layer 1 だけでは `echo '...' > /tmp/x.sh` (Bash経由の書き込み) を防げない
- Layer 2 だけでは書き込み自体を防げず、他の実行経路が見つかるリスクがある

## Consequences

### Positive

- `/tmp` スクリプト経由のhookガード迂回を完全にブロック
- 宣言的設定により、新しい一時ディレクトリやスクリプト拡張子の追加が容易
- 非スクリプトファイル (`/tmp/notes.txt`, `/tmp/output.log`) やワークスペース内のスクリプトは影響を受けない
- 既存のhookガード構造に自然に統合

### Negative

- 正当な理由で `/tmp` にスクリプトを書く必要がある場合にブロックされる（ユーザーに手動対応を依頼する必要がある）
- パターンベースの検出であるため、難読化された実行パスは検出できない可能性がある

### Alternatives Considered

- **Bash コマンド内の書き込みも Layer 1 で検出**: `echo > /tmp/x.sh` のようなパターンも Write ガードで検出する案。パターンが複雑になりすぎるため、Layer 2 で実行自体をブロックする方が確実と判断
- **一時ディレクトリへの全書き込みをブロック**: 非スクリプトファイル（ログ、テキスト等）の正当な利用まで阻害するため不採用
- **sandbox/namespace による実行制御**: devcontainer レベルでの対策は有効だが、hook レベルの防御も必要

## Status

Superseded by ADR-0040

## Date

2026-03-19
