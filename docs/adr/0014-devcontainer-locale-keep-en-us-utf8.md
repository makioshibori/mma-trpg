# ADR-0014: devcontainerのロケール設定をen_US.UTF-8のまま維持する

## Context

devcontainerで日本語を扱う上で、ロケール環境変数（LANG, LC_ALL, LC_CTYPE, LANGUAGE等）が適切に設定されているか検証した。

現在の設定状況:

- `TZ=Asia/Tokyo` — `devcontainer.json` の `containerEnv` で設定済み
- `LANG=en_US.UTF-8` — ベースイメージ (`mcr.microsoft.com/devcontainers/base:ubuntu24.04`) のデフォルト
- `LC_ALL` — 未設定
- `ja_JP.UTF-8` ロケール — 未インストール

## Decision

現状の `en_US.UTF-8` を維持し、`ja_JP.UTF-8` ロケールの追加インストールや `LANG` の変更は行わない。

## Consequences

### Positive

- `en_US.UTF-8` はUTF-8エンコーディングであり、日本語テキストの読み書き・表示は正常に動作する
- 英語のエラーメッセージにより、Stack Overflow等での検索性が高い
- ロケールパッケージの追加インストールが不要で、イメージサイズを抑えられる
- `LC_ALL` が未設定のため、必要に応じて個別カテゴリの上書きが可能

### Negative

- 日本語の辞書順ソート（`LC_COLLATE`）は利用できない
- 日本語フォーマットの日付・通貨表示（`LC_TIME`, `LC_MONETARY`）は利用できない
- CLIツールのメッセージが英語のみになる

### Alternatives Considered

- **`ja_JP.UTF-8` ロケールを追加インストールし `LANG=ja_JP.UTF-8` に変更**: 日本語ソートや日付フォーマットが利用可能になるが、開発用途では必要性が低く、イメージサイズが増加する
- **`LANGUAGE=ja:en` の設定**: CLIメッセージが日本語化されるが、エラーメッセージの検索性が下がるため採用しない

## Status

Accepted

## Date

2026-03-17
