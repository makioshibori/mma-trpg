# ADR-0011: Claude Code CLIバイナリのnamed volume永続化を見送る

## Context

devcontainer の `post-create.sh` で毎回 `curl -fsSL https://claude.ai/install.sh | bash` を実行し、約225MBのClaude Code CLIバイナリをダウンロード・インストールしている。rebuild のたびにネットワークDLが発生するため、named volume で `~/.local/share/claude` を永続化し、バージョンチェックでDLスキップする案を検討した。

調査の結果、以下が判明した:

- install.sh にはキャッシュ判定ロジックがなく、毎回フルDLが走る
- バイナリは `~/.local/share/claude/versions/<version>` に配置され、`~/.local/bin/claude` からsymlinkされる
- DLスキップを実現するには、install.sh 内部のGCSバケットURLやディレクトリ構造に依存したバージョンチェックロジックを自前で実装する必要がある

## Decision

Claude Code CLIバイナリのnamed volume永続化を見送り、毎回 install.sh でインストールする現状を維持する。

## Consequences

### Positive

- install.sh の内部実装変更（URL、ディレクトリ構造、インストール手順）に影響されない
- メンテナンスコストゼロ
- 常に最新のインストール手順が適用される

### Negative

- rebuild のたびに約225MBのダウンロードが発生する（数十秒〜数分）

### Alternatives Considered

- **named volume + バージョンチェック**: GCSバケットURLから `latest` を取得し、キャッシュ済みバイナリと比較してスキップ。DL時間を削減できるが、install.sh の内部実装（URL構造、ディレクトリ配置）に強く依存し、インストーラ更新時に壊れるリスクが高い
- **Dockerイメージにプリインストール**: Dockerfile内でインストールすればレイヤーキャッシュが効くが、バージョン固定になりCLI更新が遅れる

## Status

Rejected

## Date

2026-03-17
