# ADR-0013: direnv/mise導入見送り（現状維持）

## Context

開発環境の環境変数管理として、direnv や mise の導入を検討した。現状は `.env` ファイルと `compose.yml` の `env_file` ディレクティブで環境変数を注入している。

## Decision

direnv/mise の導入を見送り、現状の `.env` + compose `env_file` の仕組みを維持する。

理由:

- devcontainer は1プロジェクト1コンテナ構成のため、direnv/mise の主な利点（ディレクトリ移動時の自動ロード/アンロード）が活きない
- 環境変数の注入は `compose.yml` の `env_file` で既に実現済み
- 環境別プロファイルが必要になった場合は `.env.{profile}` パターンで対応可能

## Consequences

### Positive

- 追加ツールの依存が増えない
- devcontainer のセットアップがシンプルなまま維持される
- チームメンバーが新たなツールを学習する必要がない

### Negative

- ホストマシン側での環境変数自動切り替えは手動対応が必要
- 複数プロジェクトをまたぐ作業時にはdirenvの方が便利な場面がある

### Alternatives Considered

- **direnv**: `.envrc` によるディレクトリ単位の自動ロード。devcontainer内では利点が薄い
- **mise**: ツールバージョン管理 + 環境変数管理の統合ツール。devcontainer内ではDockerfileでツール管理済みのため不要

## Status

Rejected

## Date

2026-03-17
